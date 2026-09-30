import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getLocalQuestionHistory,
  saveLocalQuestionHistory,
  recordExamQuestionAnswers,
  clearQuestionHistory,
  computeCertificationCoverage,
  getQuestionHistoryStorageKey,
} from '../lib/questionHistoryService';
import type { Question, ExamDefinition, UserAnswersMap } from '@zenith-cert/shared';

const mockQuestions: Question[] = [
  {
    id: 'dp900-rel-1',
    certification: 'DP-900',
    topic: 'Relational Data on Azure',
    questionType: 'single_choice',
    questionText: 'Questão relacional 1',
    explanation: '',
    options: [
      { id: 'a', text: 'Opção A' },
      { id: 'b', text: 'Opção B' },
    ],
    correctAnswers: ['a'],
  },
  {
    id: 'dp900-rel-2',
    certification: 'DP-900',
    topic: 'Relational Data on Azure',
    questionType: 'single_choice',
    questionText: 'Questão relacional 2',
    explanation: '',
    options: [
      { id: 'a', text: 'Opção A' },
      { id: 'b', text: 'Opção B' },
    ],
    correctAnswers: ['b'],
  },
  {
    id: 'dp900-nonrel-1',
    certification: 'DP-900',
    topic: 'Non-Relational Data on Azure',
    questionType: 'single_choice',
    questionText: 'Questão não-relacional 1',
    explanation: '',
    options: [
      { id: 'a', text: 'Opção A' },
      { id: 'b', text: 'Opção B' },
    ],
    correctAnswers: ['a'],
  },
];

const mockExamDef: ExamDefinition = {
  id: 'DP-900',
  provider: 'MICROSOFT',
  title: 'Azure Data Fundamentals',
  description: 'Exame de teste',
  status: 'active',
  badge: 'DP-900',
  officialConfig: {
    questionCount: 40,
    timeLimitMinutes: 60,
  },
  topics: [
    {
      id: 'relational-data',
      label: 'Relational Data on Azure',
      matchPatterns: ['relational data', 'relational'],
      officialWeight: 0.67,
    },
    {
      id: 'non-relational-data',
      label: 'Non-Relational Data on Azure',
      matchPatterns: ['non-relational data', 'non-relational'],
      officialWeight: 0.33,
    },
  ],
};

describe('questionHistoryService', () => {
  const userId = 'user_test_456';

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('reads empty history initially', () => {
    const history = getLocalQuestionHistory(userId);
    expect(history).toEqual({});
  });

  it('saves and reads question history from localStorage', () => {
    const sampleHistory = {
      'dp900-rel-1': {
        questionId: 'dp900-rel-1',
        timesAnswered: 2,
        lastAnsweredAt: '2026-09-25T12:00:00.000Z',
        lastIsCorrect: true,
        certification: 'DP-900',
        topic: 'Relational Data on Azure',
      },
    };

    saveLocalQuestionHistory(sampleHistory, userId);
    const loaded = getLocalQuestionHistory(userId);

    expect(loaded['dp900-rel-1']).toBeDefined();
    expect(loaded['dp900-rel-1'].timesAnswered).toBe(2);
    expect(loaded['dp900-rel-1'].lastIsCorrect).toBe(true);
  });

  it('records exam answers and increments timesAnswered correctly', async () => {
    const userAnswers: UserAnswersMap = {
      0: 'a', // correct for dp900-rel-1
      1: 'a', // incorrect for dp900-rel-2 (correct is 'b')
    };

    // First attempt
    const updated = await recordExamQuestionAnswers(userId, [mockQuestions[0], mockQuestions[1]], userAnswers);

    expect(updated['dp900-rel-1'].timesAnswered).toBe(1);
    expect(updated['dp900-rel-1'].lastIsCorrect).toBe(true);

    expect(updated['dp900-rel-2'].timesAnswered).toBe(1);
    expect(updated['dp900-rel-2'].lastIsCorrect).toBe(false);

    // Second attempt answering dp900-rel-1 again
    const secondUpdate = await recordExamQuestionAnswers(userId, [mockQuestions[0]], { 0: 'a' });
    expect(secondUpdate['dp900-rel-1'].timesAnswered).toBe(2);
    expect(secondUpdate['dp900-rel-2'].timesAnswered).toBe(1);
  });

  it('computes certification and domain coverage accurately', async () => {
    await recordExamQuestionAnswers(userId, [mockQuestions[0]], { 0: 'a' });
    const history = getLocalQuestionHistory(userId);

    const coverage = computeCertificationCoverage(mockQuestions, history, mockExamDef);

    expect(coverage.certification).toBe('DP-900');
    expect(coverage.totalQuestions).toBe(3);
    expect(coverage.totalAnswered).toBe(1);
    expect(coverage.totalUnseen).toBe(2);
    expect(coverage.coveragePercentage).toBe(33); // 1 / 3 = 33%

    // Check byTopic breakdown
    const relCoverage = coverage.byTopic['relational-data'];
    expect(relCoverage).toBeDefined();
    expect(relCoverage.total).toBe(2);
    expect(relCoverage.answered).toBe(1);
    expect(relCoverage.unseen).toBe(1);
    expect(relCoverage.coveragePercentage).toBe(50);

    const nonRelCoverage = coverage.byTopic['non-relational-data'];
    expect(nonRelCoverage).toBeDefined();
    expect(nonRelCoverage.total).toBe(1);
    expect(nonRelCoverage.answered).toBe(0);
    expect(nonRelCoverage.unseen).toBe(1);
    expect(nonRelCoverage.coveragePercentage).toBe(0);
  });

  it('clears question history for a specific certification only', async () => {
    // Save history for DP-900 and AZ-900
    const history = {
      'dp900-rel-1': {
        questionId: 'dp900-rel-1',
        timesAnswered: 1,
        lastAnsweredAt: '2026-09-25T12:00:00.000Z',
        certification: 'DP-900',
      },
      'az900-core-1': {
        questionId: 'az900-core-1',
        timesAnswered: 3,
        lastAnsweredAt: '2026-09-25T12:00:00.000Z',
        certification: 'AZ-900',
      },
    };

    saveLocalQuestionHistory(history, userId);

    const cleared = await clearQuestionHistory(userId, 'DP-900');

    expect(cleared['dp900-rel-1']).toBeUndefined();
    expect(cleared['az900-core-1']).toBeDefined();
    expect(cleared['az900-core-1'].timesAnswered).toBe(3);
  });
});
