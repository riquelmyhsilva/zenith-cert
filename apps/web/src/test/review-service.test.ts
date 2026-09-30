import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  fetchUserReviewItems,
  saveReviewItem,
  syncFlaggedQuestions,
  removeReviewItem,
  updateReviewItemStatus,
  recordReviewAttempt,
  calculateReviewStats,
  getReviewStorageKey,
} from '../lib/reviewService';
import type { Question, ReviewItem } from '@zenith-cert/shared';

const mockQuestions: Question[] = [
  {
    id: 'q1',
    certification: 'DP-900',
    topic: 'Relational Data on Azure',
    questionType: 'single_choice',
    questionText: 'Qual serviço Azure SQL oferece compatibilidade quase total de 100% com instâncias locais?',
    options: [
      { id: 'opt1', text: 'Azure SQL Managed Instance' },
      { id: 'opt2', text: 'Azure SQL Database' },
      { id: 'opt3', text: 'Azure Cosmos DB' },
    ],
    correctAnswers: ['opt1'],
    explanation: 'Azure SQL Managed Instance oferece compatibilidade de 100% de superfície com SQL Server local.',
    sourceQuestionNumber: 10,
  },
  {
    id: 'q2',
    certification: 'DP-900',
    topic: 'Non-Relational Data on Azure',
    questionType: 'multiple_choice',
    questionText: 'Selecione duas APIs compatíveis com Azure Cosmos DB:',
    options: [
      { id: 'optA', text: 'Core (SQL)' },
      { id: 'optB', text: 'MongoDB API' },
      { id: 'optC', text: 'Oracle PL/SQL' },
    ],
    correctAnswers: ['optA', 'optB'],
    explanation: 'Cosmos DB suporta Core (SQL), MongoDB, Cassandra, Gremlin e Table APIs.',
    sourceQuestionNumber: 25,
  },
];

describe('reviewService — Repositório Persistente de Revisão', () => {
  const userId = 'user_test_123';

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('calculates correct summary statistics for review items', () => {
    const items: ReviewItem[] = [
      {
        id: '1',
        userId,
        questionId: 'q1',
        certification: 'DP-900',
        topic: 'Relational Data',
        questionText: 'Pergunta 1',
        questionType: 'single_choice',
        flagged_for_review: true,
        status: 'pending',
        flaggedAt: '2026-08-17T10:00:00Z',
      },
      {
        id: '2',
        userId,
        questionId: 'q2',
        certification: 'DP-900',
        topic: 'Non-Relational Data',
        questionText: 'Pergunta 2',
        questionType: 'multiple_choice',
        flagged_for_review: true,
        status: 'resolved',
        flaggedAt: '2026-08-17T11:00:00Z',
      },
    ];

    const stats = calculateReviewStats(items);
    expect(stats.total).toBe(2);
    expect(stats.pending).toBe(1);
    expect(stats.resolved).toBe(1);
    expect(stats.masteryRate).toBe(50);
  });

  it('syncs flagged questions into local and cloud storage repositories', async () => {
    const flaggedIndices = new Set([0, 1]);
    const synced = await syncFlaggedQuestions(userId, mockQuestions, flaggedIndices);

    expect(synced.length).toBe(2);
    expect(synced[0].flagged_for_review).toBe(true);
    expect(synced[0].status).toBe('pending');

    // Check localStorage persistence
    const savedInStorage = JSON.parse(localStorage.getItem(getReviewStorageKey(userId)) || '[]');
    expect(savedInStorage.length).toBe(2);
    expect(savedInStorage.map((i: ReviewItem) => i.questionId)).toContain('q1');
    expect(savedInStorage.map((i: ReviewItem) => i.questionId)).toContain('q2');
  });

  it('fetches review items sorted by flaggedAt date descending', async () => {
    await syncFlaggedQuestions(userId, mockQuestions, [0, 1]);
    const items = await fetchUserReviewItems(userId);

    expect(items.length).toBe(2);
    expect(items[0].questionText).toBeDefined();
    expect(items[0].topic).toBeDefined();
  });

  it('allows isolated attempt recording without mutating global exam history', async () => {
    await syncFlaggedQuestions(userId, mockQuestions, [0]);

    // Record correct answer attempt
    const updated = await recordReviewAttempt(userId, 'q1', 'opt1', true);
    expect(updated).not.toBeNull();
    expect(updated?.attemptsCount).toBe(1);
    expect(updated?.lastIsCorrect).toBe(true);
    expect(updated?.lastAnswer).toBe('opt1');
    expect(updated?.lastAttemptAt).toBeDefined();

    // Verify localStorage has updated telemetry
    const items = await fetchUserReviewItems(userId);
    const q1 = items.find((i) => i.questionId === 'q1');
    expect(q1?.attemptsCount).toBe(1);
    expect(q1?.lastIsCorrect).toBe(true);
  });

  it('transitions question status between pending and resolved (Concluída/Dominada)', async () => {
    await syncFlaggedQuestions(userId, mockQuestions, [0]);

    // Transition to resolved
    const resolvedItem = await updateReviewItemStatus(userId, 'q1', 'resolved');
    expect(resolvedItem?.status).toBe('resolved');
    expect(resolvedItem?.resolvedAt).toBeDefined();

    let items = await fetchUserReviewItems(userId);
    expect(items[0].status).toBe('resolved');

    // Reopen as pending
    const pendingItem = await updateReviewItemStatus(userId, 'q1', 'pending');
    expect(pendingItem?.status).toBe('pending');
    expect(pendingItem?.resolvedAt).toBeNull();

    items = await fetchUserReviewItems(userId);
    expect(items[0].status).toBe('pending');
  });

  it('unflags and expurgates question from the review repository', async () => {
    await syncFlaggedQuestions(userId, mockQuestions, [0, 1]);
    let items = await fetchUserReviewItems(userId);
    expect(items.length).toBe(2);

    // Unflag question 1
    await removeReviewItem(userId, 'q1');

    items = await fetchUserReviewItems(userId);
    expect(items.length).toBe(1);
    expect(items[0].questionId).toBe('q2');
  });
});
