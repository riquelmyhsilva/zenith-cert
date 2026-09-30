import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { getExamSessionApi } from '../lib/api';
import {
  questionSchema,
  sanitizeQuestion,
  getExamDefinition,
  matchQuestionTopic,
  getActiveExams,
  isValidatedOrNotReview,
  type Question,
  type SanitizedQuestion,
  type QuestionHistoryMap,
  getQuestionKey,
} from '@zenith-cert/shared';

async function fetchQuestions(certification = 'DP-900'): Promise<Question[]> {
  // If 'ALL' is requested, fetch all questions across all active certifications
  if (certification === 'ALL') {
    if (auth.currentUser) {
      try {
        const activeExams = getActiveExams();
        const results = await Promise.all(
          activeExams.map((exam) =>
            getExamSessionApi({
              certification: exam.id,
              mode: 'study',
              count: 500,
            }).catch(() => ({ questions: [] }))
          )
        );
        const combined = results.flatMap((r) => (r.questions || []) as Question[]);
        if (combined.length > 0) {
          return combined;
        }
      } catch (e) {
        console.warn('[useQuestions] Cloud function getExamSession multi-cert indisponível, tentando Firestore:', e);
      }
    }

    if (!db) {
      throw new Error('Instância do Firestore não disponível.');
    }

    const snapshot = await getDocs(collection(db, 'questions'));
    if (snapshot.empty) {
      return [];
    }

    const loaded: Question[] = [];
    snapshot.forEach((docSnap) => {
      const parseResult = questionSchema.safeParse({ id: docSnap.id, ...docSnap.data() });
      if (parseResult.success) {
        loaded.push(parseResult.data);
      }
    });
    return loaded;
  }

  // 1. Tenta obter via Cloud Function autenticada para a certificação informada
  if (auth.currentUser) {
    try {
      const res = await getExamSessionApi({
        certification,
        mode: 'study',
        count: 500,
      });
      if (res.questions && res.questions.length > 0) {
        return res.questions as Question[];
      }
    } catch (e) {
      console.warn('[useQuestions] Cloud function getExamSession indisponível, tentando Firestore direto:', e);
    }
  }

  // 2. Fallback para leitura do Firestore
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const q = query(collection(db, 'questions'), where('certification', '==', certification));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    throw new Error(`Nenhuma questão encontrada para a certificação "${certification}".`);
  }

  const loaded: Question[] = [];
  snapshot.forEach((docSnap) => {
    const parseResult = questionSchema.safeParse({ id: docSnap.id, ...docSnap.data() });
    if (parseResult.success) {
      loaded.push(parseResult.data);
    } else {
      console.warn(`[useQuestions] Questão inválida ignorada (ID: ${docSnap.id}):`, parseResult.error.issues);
    }
  });

  if (loaded.length === 0) {
    throw new Error('Nenhuma questão válida encontrada no banco de dados.');
  }

  return loaded;
}

export interface UseQuestionsOptions {
  userId?: string | null;
  enabled?: boolean;
}

export function useQuestions(
  certification = 'DP-900',
  options: UseQuestionsOptions = {}
) {
  const { userId, enabled = true } = options;

  return useQuery({
    queryKey: ['questions', certification, userId || 'anonymous'],
    queryFn: () => fetchQuestions(certification),
    enabled,
    staleTime: 1000 * 60 * 30, // 30 minutes cache
  });
}

/**
 * Returns how many times a question has been answered according to question history.
 */
function getQuestionTimesAnswered(
  q: Question,
  fallbackIndex = 0,
  questionHistory?: QuestionHistoryMap | Set<string> | string[]
): number {
  if (!questionHistory) return 0;

  const qKey = getQuestionKey(q, fallbackIndex);

  if (questionHistory instanceof Set) {
    if (questionHistory.has(qKey) || (q.id && questionHistory.has(q.id))) {
      return 1;
    }
    return 0;
  }

  if (Array.isArray(questionHistory)) {
    if (questionHistory.includes(qKey) || (q.id && questionHistory.includes(q.id))) {
      return 1;
    }
    return 0;
  }

  const historyMap = questionHistory as QuestionHistoryMap;
  const entry = historyMap[qKey] || (q.id ? historyMap[q.id] : undefined);
  if (entry && typeof entry.timesAnswered === 'number') {
    return entry.timesAnswered;
  }
  return 0;
}

function hasQuestionHistory(
  questionHistory?: QuestionHistoryMap | Set<string> | string[]
): boolean {
  if (!questionHistory) return false;
  if (questionHistory instanceof Set) return questionHistory.size > 0;
  if (Array.isArray(questionHistory)) return questionHistory.length > 0;
  return Object.keys(questionHistory).length > 0;
}

/**
 * Organizes questions into tiers based on times answered (0 = unseen, 1 = once, 2 = twice, etc.),
 * randomly shuffles within each tier, and concatenates them ascendingly.
 * This guarantees that unseen questions are always picked first, and when repetition is necessary,
 * questions answered fewer times are preferred.
 */
function prioritizeLeastAnsweredQuestions(
  questionsList: Question[],
  questionHistory?: QuestionHistoryMap | Set<string> | string[],
  shuffle = true
): Question[] {
  if (!hasQuestionHistory(questionHistory)) {
    return shuffle ? shuffleArray(questionsList) : questionsList;
  }

  const groups: Map<number, Question[]> = new Map();
  questionsList.forEach((q, idx) => {
    const times = getQuestionTimesAnswered(q, idx, questionHistory);
    if (!groups.has(times)) {
      groups.set(times, []);
    }
    groups.get(times)!.push(q);
  });

  const sortedTiers = Array.from(groups.keys()).sort((a, b) => a - b);
  const result: Question[] = [];

  sortedTiers.forEach((tier) => {
    const tierQuestions = groups.get(tier)!;
    result.push(...(shuffle ? shuffleArray(tierQuestions) : tierQuestions));
  });

  return result;
}

/**
 * Samples a balanced question set for official, study, or custom exams.
 * When mode === 'official', returns sanitized questions (with answers omitted).
 * If avoidRepeats is true (default), prioritizes unseen questions proportionally per domain.
 */
export function generateExamSet(
  allQuestions: Question[],
  options: {
    certification?: string;
    mode?: 'official' | 'study' | 'full';
    count?: number;
    topic?: string | null;
    shuffle?: boolean;
    sanitize?: boolean;
    includeAdminDebug?: boolean;
    onlyValidated?: boolean;
    questionHistory?: QuestionHistoryMap | Set<string> | string[];
    avoidRepeats?: boolean;
  } = {}
): { examQuestions: Question[] | SanitizedQuestion[]; fullQuestions: Question[] } {
  const {
    certification,
    mode = 'official',
    count = 40,
    topic = null,
    shuffle = true,
    sanitize = false,
    includeAdminDebug = false,
    onlyValidated = false,
    questionHistory,
    avoidRepeats = true,
  } = options;

  const targetCert = certification || allQuestions[0]?.certification || 'DP-900';
  let filtered = allQuestions.filter(
    (q) => !targetCert || (q.certification || '').toUpperCase() === targetCert.toUpperCase()
  );

  if (filtered.length === 0 && allQuestions.length > 0) {
    filtered = [...allQuestions];
  }

  if (onlyValidated) {
    filtered = filtered.filter(isValidatedOrNotReview);
  }

  if (topic && topic !== 'all') {
    const examDefForTopic = getExamDefinition(targetCert);
    const targetTopicDef = examDefForTopic?.topics.find((t) => t.id === topic || t.label.toLowerCase() === topic.toLowerCase());
    filtered = filtered.filter((q) => {
      if (targetTopicDef) {
        return matchQuestionTopic(q.topic, targetTopicDef);
      }
      return (q.topic || '').toLowerCase() === topic.toLowerCase();
    });
  }

  let selected: Question[] = [];
  const examDef = getExamDefinition(targetCert);

  if (mode === 'full') {
    selected = shuffle ? shuffleArray(filtered) : filtered;
  } else if (topic && topic !== 'all') {
    const subset = avoidRepeats
      ? prioritizeLeastAnsweredQuestions(filtered, questionHistory, shuffle)
      : (shuffle ? shuffleArray(filtered) : filtered);
    selected = subset.slice(0, Math.min(count, subset.length));
  } else if (examDef && examDef.topics.length > 0) {
    const targetTotal = Math.min(count, filtered.length);

    // Balanced topic distribution based on Exam Registry
    const byTopic: Record<string, Question[]> = {};
    examDef.topics.forEach((t) => {
      byTopic[t.id] = [];
    });

    filtered.forEach((q) => {
      const matched = examDef.topics.find((t) => matchQuestionTopic(q.topic, t));
      if (matched) {
        byTopic[matched.id].push(q);
      }
    });

    Object.keys(byTopic).forEach((k) => {
      if (avoidRepeats) {
        byTopic[k] = prioritizeLeastAnsweredQuestions(byTopic[k], questionHistory, shuffle);
      } else {
        byTopic[k] = shuffle ? shuffleArray(byTopic[k]) : byTopic[k];
      }
    });

    // Largest remainder method (Hamilton method) to guarantee exact total count
    const allocations = examDef.topics.map((t) => {
      const exact = targetTotal * t.officialWeight;
      const floor = Math.floor(exact);
      const remainder = exact - floor;
      return { topicId: t.id, floor, remainder };
    });

    const currentAllocated = allocations.reduce((sum, a) => sum + a.floor, 0);
    const needed = targetTotal - currentAllocated;

    const sortedAllocations = [...allocations].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < needed; i++) {
      sortedAllocations[i % sortedAllocations.length].floor += 1;
    }

    allocations.forEach((a) => {
      const list = byTopic[a.topicId] || [];
      selected.push(...list.slice(0, a.floor));
    });

    // If any topic had fewer questions than allocated, fill from remaining
    if (selected.length < targetTotal) {
      const remaining = filtered.filter((q) => !selected.includes(q));
      const prioritizedRemaining = avoidRepeats
        ? prioritizeLeastAnsweredQuestions(remaining, questionHistory, shuffle)
        : (shuffle ? shuffleArray(remaining) : remaining);
      selected.push(...prioritizedRemaining.slice(0, targetTotal - selected.length));
    }

    // Safety clamp to guarantee exact target count
    if (selected.length > targetTotal) {
      selected = selected.slice(0, targetTotal);
    }
  } else {
    const prioritized = avoidRepeats
      ? prioritizeLeastAnsweredQuestions(filtered, questionHistory, shuffle)
      : (shuffle ? shuffleArray(filtered) : filtered);
    selected = prioritized.slice(0, count);
  }

  const finalFull = shuffle ? shuffleArray(selected) : selected;

  if (sanitize || mode === 'official') {
    const sanitized = finalFull.map((q) => sanitizeQuestion(q, { includeAdminDebug }));
    return {
      examQuestions: sanitized as Question[],
      fullQuestions: finalFull,
    };
  }

  return {
    examQuestions: finalFull,
    fullQuestions: finalFull,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
