import type {
  Question,
  UserAnswerValue,
  UserAnswersMap,
  ExamAttempt,
  TopicStat,
} from './question-schemas.js';

/**
 * Evaluates whether a given user answer for a question is correct.
 * Fully defensive against malformed, undefined, or invalid type payloads.
 */
export function evaluateQuestionAnswer(q: Question, answer: UserAnswerValue | unknown): boolean {
  if (answer === undefined || answer === null) return false;

  switch (q.questionType) {
    case 'single_choice': {
      const correct = q.correctAnswers?.[0];
      if (!correct) return false;
      return String(answer).trim().toLowerCase() === String(correct).trim().toLowerCase();
    }

    case 'multiple_choice': {
      if (!Array.isArray(answer) || !Array.isArray(q.correctAnswers)) return false;
      const correctSet = new Set(q.correctAnswers.map((x) => String(x).trim().toLowerCase()));
      const userSet = new Set(answer.map((x) => String(x).trim().toLowerCase()));
      if (correctSet.size !== userSet.size) return false;
      for (const item of correctSet) {
        if (!userSet.has(item)) return false;
      }
      return true;
    }

    case 'dropdown': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const ansMap = answer as Record<string, string>;
      const correctMap = q.correctAnswers || {};
      const keys = Object.keys(correctMap);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return (
          String(ansMap[key] || '').trim().toLowerCase() ===
          String(correctMap[key] || '').trim().toLowerCase()
        );
      });
    }

    case 'yes_no_grid': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const ansMap = answer as Record<string, string>;
      const correctMap = q.correctAnswers || {};
      const keys = Object.keys(correctMap);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return (
          String(ansMap[key] || '').trim().toLowerCase() ===
          String(correctMap[key] || '').trim().toLowerCase()
        );
      });
    }

    case 'drag_and_drop': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const ansMap = answer as Record<string, string>;
      const correctMapping = q.correctMapping || {};
      const keys = Object.keys(correctMapping);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return (
          String(ansMap[key] || '').trim().toLowerCase() ===
          String(correctMapping[key] || '').trim().toLowerCase()
        );
      });
    }

    default:
      return false;
  }
}

/**
 * Calculates domain breakdown, percentage, 0-1000 scaled score, and pass/fail threshold.
 */
export function gradeExamSubmission({
  questions,
  userAnswers,
  certification = 'DP-900',
  mode = 'official',
  timeSpentSeconds = 0,
  userId,
}: {
  questions: Question[];
  userAnswers: UserAnswersMap;
  certification?: string;
  mode?: 'official' | 'study' | 'full';
  timeSpentSeconds?: number;
  userId?: string;
}): ExamAttempt {
  let correctCount = 0;
  const topicStats: Record<string, TopicStat> = {};

  questions.forEach((q, idx) => {
    const topicKey = (q.topic || 'Conceitos Gerais').toLowerCase();
    if (!topicStats[topicKey]) {
      topicStats[topicKey] = {
        name: q.topic || 'Conceitos Gerais',
        total: 0,
        correct: 0,
      };
    }
    topicStats[topicKey].total++;

    const isCorrect = evaluateQuestionAnswer(q, userAnswers[idx]);
    if (isCorrect) {
      correctCount++;
      topicStats[topicKey].correct++;
    }
  });

  const totalQuestions = questions.length;
  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const scaledScore = Math.round(scorePercentage * 10);
  const passed = scorePercentage >= 70;

  return {
    userId,
    certification,
    mode,
    totalQuestions,
    correctCount,
    scorePercentage,
    scaledScore,
    passed,
    timeSpentSeconds,
    topicBreakdown: topicStats,
    createdAt: new Date().toISOString(),
  };
}
