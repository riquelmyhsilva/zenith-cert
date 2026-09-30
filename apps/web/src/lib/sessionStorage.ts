import type { Question, ExamConfig, UserAnswersMap } from '@zenith-cert/shared';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export const ACTIVE_EXAM_SESSION_KEY = 'zenith_active_exam_session';

export interface ActiveExamSession {
  attemptId?: string;
  questions: Question[];
  fullQuestions: Question[];
  config: ExamConfig;
  currentIndex: number;
  userAnswers: UserAnswersMap;
  flaggedIndices: number[];
  checkedIndices: number[];
  navigatedIndices?: number[];
  timeSpent: number;
  timeRemaining: number;
  savedAt: number;
  isDebugMode?: boolean;
}

export function getActiveExamSession(): ActiveExamSession | null {
  try {
    let raw: string | null = null;
    if (typeof localStorage !== 'undefined') {
      raw = localStorage.getItem(ACTIVE_EXAM_SESSION_KEY);
    }
    if (!raw && typeof sessionStorage !== 'undefined') {
      raw = sessionStorage.getItem(ACTIVE_EXAM_SESSION_KEY);
    }

    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.questions) &&
      parsed.questions.length > 0 &&
      parsed.config
    ) {
      return {
        attemptId: typeof parsed.attemptId === 'string' && parsed.attemptId ? parsed.attemptId : undefined,
        questions: parsed.questions,
        fullQuestions: Array.isArray(parsed.fullQuestions) ? parsed.fullQuestions : parsed.questions,
        config: parsed.config,
        currentIndex: typeof parsed.currentIndex === 'number' ? parsed.currentIndex : 0,
        userAnswers: parsed.userAnswers && typeof parsed.userAnswers === 'object' ? parsed.userAnswers : {},
        flaggedIndices: Array.isArray(parsed.flaggedIndices) ? parsed.flaggedIndices : [],
        checkedIndices: Array.isArray(parsed.checkedIndices) ? parsed.checkedIndices : [],
        navigatedIndices: Array.isArray(parsed.navigatedIndices) ? parsed.navigatedIndices : [],
        timeSpent: typeof parsed.timeSpent === 'number' ? parsed.timeSpent : 0,
        timeRemaining: typeof parsed.timeRemaining === 'number' ? parsed.timeRemaining : 0,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
        isDebugMode: typeof parsed.isDebugMode === 'boolean' ? parsed.isDebugMode : Boolean(parsed.config?.isDebugMode),
      };
    }
  } catch (err) {
    console.warn('[sessionStorage] Failed to read active exam session:', err);
  }
  return null;
}

export function saveActiveExamSession(session: ActiveExamSession): void {
  try {
    const serialized = JSON.stringify(session);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACTIVE_EXAM_SESSION_KEY, serialized);
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(ACTIVE_EXAM_SESSION_KEY, serialized);
    }
  } catch (err) {
    console.warn('[sessionStorage] Failed to save active exam session:', err);
  }
}

export function clearActiveExamSession(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ACTIVE_EXAM_SESSION_KEY);
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ACTIVE_EXAM_SESSION_KEY);
    }
  } catch (err) {
    console.warn('[sessionStorage] Failed to clear active exam session:', err);
  }
}

export function hasActiveExamSession(): boolean {
  return getActiveExamSession() !== null;
}

/**
 * Saves or updates an active exam session draft in Cloud Firestore under exam_drafts/{userId}.
 */
export async function saveCloudExamDraft(userId: string, session: ActiveExamSession): Promise<void> {
  if (!db || !userId) return;
  try {
    const draftRef = doc(db, 'exam_drafts', userId);
    await setDoc(draftRef, {
      ...session,
      userId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[sessionStorage] Failed to save cloud exam draft:', err);
  }
}

/**
 * Retrieves an active exam draft from Cloud Firestore for the specified userId.
 */
export async function fetchCloudExamDraft(userId: string): Promise<ActiveExamSession | null> {
  if (!db || !userId) return null;
  try {
    const draftRef = doc(db, 'exam_drafts', userId);
    const snap = await getDoc(draftRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data && Array.isArray(data.questions) && data.questions.length > 0 && data.config) {
        return {
          attemptId: typeof data.attemptId === 'string' && data.attemptId ? data.attemptId : undefined,
          questions: data.questions,
          fullQuestions: Array.isArray(data.fullQuestions) ? data.fullQuestions : data.questions,
          config: data.config,
          currentIndex: typeof data.currentIndex === 'number' ? data.currentIndex : 0,
          userAnswers: data.userAnswers && typeof data.userAnswers === 'object' ? data.userAnswers : {},
          flaggedIndices: Array.isArray(data.flaggedIndices) ? data.flaggedIndices : [],
          checkedIndices: Array.isArray(data.checkedIndices) ? data.checkedIndices : [],
          navigatedIndices: Array.isArray(data.navigatedIndices) ? data.navigatedIndices : [],
          timeSpent: typeof data.timeSpent === 'number' ? data.timeSpent : 0,
          timeRemaining: typeof data.timeRemaining === 'number' ? data.timeRemaining : 0,
          savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
          isDebugMode: typeof data.isDebugMode === 'boolean' ? data.isDebugMode : Boolean(data.config?.isDebugMode),
        };
      }
    }
  } catch (err) {
    console.warn('[sessionStorage] Failed to fetch cloud exam draft:', err);
  }
  return null;
}

/**
 * Deletes an active exam draft from Cloud Firestore when finalized or discarded.
 */
export async function deleteCloudExamDraft(userId: string): Promise<void> {
  if (!db || !userId) return;
  try {
    const draftRef = doc(db, 'exam_drafts', userId);
    await deleteDoc(draftRef);
  } catch (err) {
    console.warn('[sessionStorage] Failed to delete cloud exam draft:', err);
  }
}
