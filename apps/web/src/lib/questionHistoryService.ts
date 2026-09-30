import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  type Question,
  type UserAnswersMap,
  type ExamDefinition,
  type QuestionHistoryEntry,
  type QuestionHistoryMap,
  evaluateQuestionAnswer,
  matchQuestionTopic,
  getQuestionKey,
} from '@zenith-cert/shared';

const LOCAL_QUESTION_HISTORY_KEY_PREFIX = 'zenith_question_history_';

export function getQuestionHistoryStorageKey(userId?: string | null): string {
  return `${LOCAL_QUESTION_HISTORY_KEY_PREFIX}${userId || 'local'}`;
}

/**
 * Reads question history map from localStorage
 */
export function getLocalQuestionHistory(userId?: string | null): QuestionHistoryMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(getQuestionHistoryStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    console.warn('[questionHistoryService] Failed to read local question history:', e);
    return {};
  }
}

/**
 * Saves question history map to localStorage
 */
export function saveLocalQuestionHistory(history: QuestionHistoryMap, userId?: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getQuestionHistoryStorageKey(userId), JSON.stringify(history));
  } catch (e) {
    console.warn('[questionHistoryService] Failed to save local question history:', e);
  }
}

/**
 * Fetches question history from Firestore and merges with localStorage
 */
export async function fetchUserQuestionHistory(userId?: string | null): Promise<QuestionHistoryMap> {
  const localHistory = getLocalQuestionHistory(userId);

  if (!db || !userId) {
    return localHistory;
  }

  try {
    const subColRef = collection(db, 'users', userId, 'question_history');
    const snapshot = await getDocs(subColRef);

    if (snapshot.empty) {
      // If local history has items, background sync to Firestore
      const entries = Object.values(localHistory);
      if (entries.length > 0) {
        entries.forEach((entry) => {
          setDoc(doc(db, 'users', userId, 'question_history', entry.questionId), {
            ...entry,
            userId,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        });
      }
      return localHistory;
    }

    const merged: QuestionHistoryMap = { ...localHistory };

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as QuestionHistoryEntry;
      const qId = data.questionId || docSnap.id;
      const existing = merged[qId];

      if (!existing) {
        merged[qId] = {
          ...data,
          questionId: qId,
        };
      } else {
        // Merge choosing highest timesAnswered and newest timestamp
        const timeCloud = data.lastAnsweredAt ? new Date(data.lastAnsweredAt).getTime() : 0;
        const timeLocal = existing.lastAnsweredAt ? new Date(existing.lastAnsweredAt).getTime() : 0;
        merged[qId] = {
          questionId: qId,
          timesAnswered: Math.max(existing.timesAnswered || 0, data.timesAnswered || 0),
          lastAnsweredAt: timeCloud >= timeLocal ? data.lastAnsweredAt : existing.lastAnsweredAt,
          lastIsCorrect: timeCloud >= timeLocal ? data.lastIsCorrect : existing.lastIsCorrect,
          certification: data.certification || existing.certification,
          topic: data.topic || existing.topic,
        };
      }
    });

    saveLocalQuestionHistory(merged, userId);
    return merged;
  } catch (e) {
    console.warn('[questionHistoryService] Failed to fetch Firestore question history, falling back to local:', e);
    return localHistory;
  }
}

/**
 * Records answers from an exam attempt or study session
 */
export async function recordExamQuestionAnswers(
  userId: string | null | undefined,
  questions: Question[],
  userAnswers: UserAnswersMap
): Promise<QuestionHistoryMap> {
  const current = getLocalQuestionHistory(userId);
  const updated: QuestionHistoryMap = { ...current };
  const now = new Date().toISOString();

  questions.forEach((q, idx) => {
    // Only record if an answer was actually given (or in finished exam where question was presented)
    const answer = userAnswers[idx];
    const hasAnswered = answer !== undefined && answer !== null;
    const qId = getQuestionKey(q, idx);
    const existing = updated[qId];

    const isCorrect = hasAnswered ? evaluateQuestionAnswer(q, answer) : undefined;
    const newTimesAnswered = (existing?.timesAnswered || 0) + 1;

    const entry: QuestionHistoryEntry = {
      questionId: qId,
      timesAnswered: newTimesAnswered,
      lastAnsweredAt: now,
      lastIsCorrect: isCorrect,
      certification: q.certification,
      topic: q.topic,
    };

    updated[qId] = entry;

    // Background firestore sync
    if (db && userId) {
      setDoc(
        doc(db, 'users', userId, 'question_history', qId),
        {
          ...entry,
          userId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => {
        console.warn('[questionHistoryService] Failed to sync answered question to cloud:', err);
      });
    }
  });

  saveLocalQuestionHistory(updated, userId);
  return updated;
}

/**
 * Clears question history (for an entire certification or globally)
 */
export async function clearQuestionHistory(
  userId: string | null | undefined,
  certification?: string
): Promise<QuestionHistoryMap> {
  const current = getLocalQuestionHistory(userId);
  const updated: QuestionHistoryMap = {};
  const toDeleteCloudIds: string[] = [];

  Object.entries(current).forEach(([qId, entry]) => {
    if (
      certification &&
      entry.certification &&
      entry.certification.toUpperCase() !== certification.toUpperCase()
    ) {
      updated[qId] = entry;
    } else if (!certification) {
      // global reset: keep nothing
    } else {
      toDeleteCloudIds.push(qId);
    }
  });

  saveLocalQuestionHistory(updated, userId);

  if (db && userId && toDeleteCloudIds.length > 0) {
    toDeleteCloudIds.forEach((id) => {
      deleteDoc(doc(db, 'users', userId, 'question_history', id)).catch(() => {});
    });
  }

  return updated;
}

export interface TopicCoverageStat {
  topicId: string;
  topicLabel: string;
  total: number;
  answered: number;
  unseen: number;
  coveragePercentage: number;
}

export interface CertificationCoverage {
  certification: string;
  totalQuestions: number;
  totalAnswered: number;
  totalUnseen: number;
  coveragePercentage: number;
  byTopic: Record<string, TopicCoverageStat>;
}

/**
 * Computes coverage statistics for a certification based on questions and question history
 */
export function computeCertificationCoverage(
  questions: Question[],
  history: QuestionHistoryMap,
  examDef?: ExamDefinition | null
): CertificationCoverage {
  const targetCert = examDef?.id || questions[0]?.certification || 'DP-900';
  const certQuestions = questions.filter(
    (q) => !q.certification || q.certification.toUpperCase() === targetCert.toUpperCase()
  );

  let totalAnswered = 0;
  const answeredSet = new Set<string>();

  certQuestions.forEach((q, idx) => {
    const qKey = getQuestionKey(q, idx);
    const entry = history[qKey] || (q.id ? history[q.id] : undefined);
    if (entry && entry.timesAnswered > 0) {
      answeredSet.add(qKey);
      totalAnswered++;
    }
  });

  const totalQuestions = certQuestions.length;
  const totalUnseen = Math.max(0, totalQuestions - totalAnswered);
  const coveragePercentage = totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

  const byTopic: Record<string, TopicCoverageStat> = {};

  if (examDef && examDef.topics) {
    const questionsByTopic: Record<string, Question[]> = {};
    examDef.topics.forEach((t) => {
      questionsByTopic[t.id] = [];
    });

    certQuestions.forEach((q) => {
      const matched = examDef.topics.find((t) => matchQuestionTopic(q.topic, t));
      if (matched) {
        questionsByTopic[matched.id].push(q);
      }
    });

    examDef.topics.forEach((t) => {
      const topicQuestions = questionsByTopic[t.id] || [];
      let topicAnswered = 0;

      topicQuestions.forEach((q, idx) => {
        const qKey = getQuestionKey(q, idx);
        const entry = history[qKey] || (q.id ? history[q.id] : undefined);
        if (entry && entry.timesAnswered > 0) {
          topicAnswered++;
        }
      });

      const topicTotal = topicQuestions.length;
      const topicUnseen = Math.max(0, topicTotal - topicAnswered);
      const topicPercent = topicTotal > 0 ? Math.round((topicAnswered / topicTotal) * 100) : 0;

      byTopic[t.id] = {
        topicId: t.id,
        topicLabel: t.label,
        total: topicTotal,
        answered: topicAnswered,
        unseen: topicUnseen,
        coveragePercentage: topicPercent,
      };
    });
  }

  return {
    certification: targetCert,
    totalQuestions,
    totalAnswered,
    totalUnseen,
    coveragePercentage,
    byTopic,
  };
}
