import type { ExamAttempt } from './question-schemas.js';

export interface GlobalExamMetrics {
  totalExams: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  totalIncorrect: number;
  overallAccuracy: number;
  avgScorePercentage: number;
  avgScaledScore: number;
  passedExams: number;
  passRate: number;
  totalTimeSpentSeconds: number;
  avgTimePerExamSeconds: number;
  avgTimePerQuestionSeconds: number;
}

export type ProficiencyStatus = 'critical' | 'adequate' | 'mastered';

export interface DomainProficiency {
  topicKey: string;
  topicName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercentage: number;
  status: ProficiencyStatus;
  recommendation: string;
}

export interface CriticalGap {
  topicKey: string;
  topicName: string;
  accuracyPercentage: number;
  correctCount: number;
  totalQuestions: number;
  severity: 'high' | 'medium';
}

export interface AnalyticsReport {
  global: GlobalExamMetrics;
  domains: DomainProficiency[];
  criticalGaps: CriticalGap[];
  history: ExamAttempt[];
  hasData: boolean;
}

/**
 * Standard known domains for certifications with canonical names
 */
const CANONICAL_DOMAINS: Record<string, string> = {
  // DP-900
  'relational data': 'Relational Data on Azure',
  'relational data on azure': 'Relational Data on Azure',
  'analytics workloads': 'Analytics Workloads on Azure',
  'analytics workloads on azure': 'Analytics Workloads on Azure',
  'non-relational data': 'Non-Relational Data on Azure',
  'non-relational data on azure': 'Non-Relational Data on Azure',
  'core data concepts': 'Core Data Concepts',
  // DP-700
  'ingest and transform data': 'Ingest and transform data',
  'ingest and transform': 'Ingest and transform data',
  'monitor and optimize data analytics solutions': 'Monitor and optimize data analytics solutions',
  'monitor and optimize': 'Monitor and optimize data analytics solutions',
  'design and implement data security and governance': 'Design and implement data security and governance',
  'data security and governance': 'Design and implement data security and governance',
  'design and implement a data analytics architecture': 'Design and implement a data analytics architecture',
  'data analytics architecture': 'Design and implement a data analytics architecture',
  // DP-600
  'prepare and serve data': 'Prepare and serve data',
  'prepare and serve': 'Prepare and serve data',
  'implement and manage semantic models': 'Implement and manage semantic models',
  'semantic models': 'Implement and manage semantic models',
  'plan, implement, and manage a solution for data analytics': 'Plan, implement, and manage a solution for data analytics',
  'plan, implement, and manage': 'Plan, implement, and manage a solution for data analytics',
  'explore and analyze data': 'Explore and analyze data',
  'explore and analyze': 'Explore and analyze data',
  // AI-901
  'generative ai and ai agents': 'Generative AI and AI agents',
  'generative ai': 'Generative AI and AI agents',
  'ai agents': 'Generative AI and AI agents',
  'content understanding and information extraction': 'Content understanding and information extraction',
  'content understanding': 'Content understanding and information extraction',
  'information extraction': 'Content understanding and information extraction',
  'responsible ai': 'Responsible AI',
  'speech and conversational ai': 'Speech and conversational AI',
  'speech': 'Speech and conversational AI',
  'conversational ai': 'Speech and conversational AI',
  'natural language processing': 'Natural language processing',
  'nlp': 'Natural language processing',
  'identify ai concepts and capabilities': 'Identify AI concepts and capabilities',
  'ai concepts and capabilities': 'Identify AI concepts and capabilities',
  'ai concepts': 'Identify AI concepts and capabilities',
  'implement ai solutions by using microsoft foundry': 'Implement AI solutions by using Microsoft Foundry',
  'implement ai solutions': 'Implement AI solutions by using Microsoft Foundry',
  'microsoft foundry': 'Implement AI solutions by using Microsoft Foundry',
};

/**
 * Normalizes topic names to standardized readable format
 */
export function normalizeTopicName(topicKey: string): string {
  const normalized = topicKey.trim().toLowerCase();
  if (CANONICAL_DOMAINS[normalized]) {
    return CANONICAL_DOMAINS[normalized];
  }
  // Fallback: title-case words
  return topicKey
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
}

/**
 * Pure aggregation pipeline for exam attempts.
 * Guaranteed to derive only from finalized attempts.
 */
export function calculateAnalytics(attempts: ExamAttempt[]): AnalyticsReport {
  if (!attempts || attempts.length === 0) {
    return {
      global: {
        totalExams: 0,
        totalQuestionsAnswered: 0,
        totalCorrect: 0,
        totalIncorrect: 0,
        overallAccuracy: 0,
        avgScorePercentage: 0,
        avgScaledScore: 0,
        passedExams: 0,
        passRate: 0,
        totalTimeSpentSeconds: 0,
        avgTimePerExamSeconds: 0,
        avgTimePerQuestionSeconds: 0,
      },
      domains: [],
      criticalGaps: [],
      history: [],
      hasData: false,
    };
  }

  let totalQuestionsAnswered = 0;
  let totalCorrect = 0;
  let sumScorePercentage = 0;
  let sumScaledScore = 0;
  let passedExams = 0;
  let totalTimeSpentSeconds = 0;

  const domainAggregates: Record<
    string,
    {
      topicKey: string;
      topicName: string;
      total: number;
      correct: number;
    }
  > = {};

  attempts.forEach((attempt) => {
    totalQuestionsAnswered += Number(attempt.totalQuestions || 0);
    totalCorrect += Number(attempt.correctCount || 0);
    sumScorePercentage += Number(attempt.scorePercentage || 0);
    sumScaledScore += Number(attempt.scaledScore || 0);
    if (attempt.passed) {
      passedExams++;
    }
    totalTimeSpentSeconds += Number(attempt.timeSpentSeconds || 0);

    // Aggregate topic breakdowns
    if (attempt.topicBreakdown && typeof attempt.topicBreakdown === 'object') {
      Object.entries(attempt.topicBreakdown).forEach(([rawKey, stat]) => {
        if (!stat) return;
        const normalizedKey = rawKey.trim().toLowerCase();
        const displayName = stat.name || normalizeTopicName(normalizedKey);

        if (!domainAggregates[normalizedKey]) {
          domainAggregates[normalizedKey] = {
            topicKey: normalizedKey,
            topicName: displayName,
            total: 0,
            correct: 0,
          };
        }

        domainAggregates[normalizedKey].total += Number(stat.total || 0);
        domainAggregates[normalizedKey].correct += Number(stat.correct || 0);
      });
    }
  });

  const totalExams = attempts.length;
  const totalIncorrect = Math.max(0, totalQuestionsAnswered - totalCorrect);
  const overallAccuracy =
    totalQuestionsAnswered > 0
      ? Math.round((totalCorrect / totalQuestionsAnswered) * 100)
      : 0;
  const avgScorePercentage =
    totalExams > 0 ? Math.round(sumScorePercentage / totalExams) : 0;
  const avgScaledScore =
    totalExams > 0 ? Math.round(sumScaledScore / totalExams) : 0;
  const passRate =
    totalExams > 0 ? Math.round((passedExams / totalExams) * 100) : 0;
  const avgTimePerExamSeconds =
    totalExams > 0 ? Math.round(totalTimeSpentSeconds / totalExams) : 0;
  const avgTimePerQuestionSeconds =
    totalQuestionsAnswered > 0
      ? Math.round(totalTimeSpentSeconds / totalQuestionsAnswered)
      : 0;

  const domains: DomainProficiency[] = Object.values(domainAggregates).map((d) => {
    const accuracy = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
    const incorrect = Math.max(0, d.total - d.correct);

    let status: ProficiencyStatus = 'adequate';
    let recommendation = 'Desempenho satisfatório dentro da margem de aprovação.';

    if (accuracy < 70) {
      status = 'critical';
      recommendation = 'Abaixo da linha de corte oficial (70%). Recomenda-se revisão imediata deste domínio.';
    } else if (accuracy >= 90) {
      status = 'mastered';
      recommendation = 'Excelente domínio conceitual e alta taxa de assertividade.';
    }

    return {
      topicKey: d.topicKey,
      topicName: normalizeTopicName(d.topicName),
      totalQuestions: d.total,
      correctCount: d.correct,
      incorrectCount: incorrect,
      accuracyPercentage: accuracy,
      status,
      recommendation,
    };
  });

  // Sort domains by accuracy ascending (weakest first to prioritize critical areas)
  domains.sort((a, b) => a.accuracyPercentage - b.accuracyPercentage);

  // Critical gaps are domains with accuracy < 70%
  const criticalGaps: CriticalGap[] = domains
    .filter((d) => d.status === 'critical' && d.totalQuestions > 0)
    .map((d) => ({
      topicKey: d.topicKey,
      topicName: d.topicName,
      accuracyPercentage: d.accuracyPercentage,
      correctCount: d.correctCount,
      totalQuestions: d.totalQuestions,
      severity: d.accuracyPercentage < 50 ? 'high' : 'medium',
    }));

  return {
    global: {
      totalExams,
      totalQuestionsAnswered,
      totalCorrect,
      totalIncorrect,
      overallAccuracy,
      avgScorePercentage,
      avgScaledScore,
      passedExams,
      passRate,
      totalTimeSpentSeconds,
      avgTimePerExamSeconds,
      avgTimePerQuestionSeconds,
    },
    domains,
    criticalGaps,
    history: attempts,
    hasData: true,
  };
}
