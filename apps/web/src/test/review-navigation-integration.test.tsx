import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { HubScreen } from '../screens/HubScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { ResultsScreen } from '../screens/ResultsScreen';
import { saveLocalReviewItems } from '../lib/reviewService';
import type { ExamAttempt, Question, ReviewItem } from '@zenith-cert/shared';

// Mock useAuth
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'user_nav_test', displayName: 'Candidato Azure' },
    loading: false,
    isAdmin: false,
  }),
}));

const mockAttempt: ExamAttempt = {
  certification: 'DP-900',
  mode: 'official',
  totalQuestions: 2,
  correctCount: 1,
  scorePercentage: 50,
  scaledScore: 500,
  passed: false,
  timeSpentSeconds: 120,
  topicBreakdown: {},
};

const mockQuestions: Question[] = [
  {
    id: 'q1',
    certification: 'DP-900',
    topic: 'Relational Data on Azure',
    questionType: 'single_choice',
    questionText: 'Questão 1',
    options: [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
    ],
    correctAnswers: ['1'],
    explanation: 'Explicação teste',
  },
];

describe('Review Module Navigation & Cross-Screen Integration', () => {
  const userId = 'user_nav_test';

  beforeEach(() => {
    localStorage.clear();
    const items: ReviewItem[] = [
      {
        id: 'q1',
        userId,
        questionId: 'q1',
        certification: 'DP-900',
        topic: 'Relational Data on Azure',
        questionText: 'Questão 1',
        questionType: 'single_choice',
        flagged_for_review: true,
        status: 'pending',
        flaggedAt: new Date().toISOString(),
      },
    ];
    saveLocalReviewItems(items, userId);
  });

  it('navigates from HubScreen to ReviewScreen via header tab and quick card', async () => {
    const handleOpenReview = vi.fn();
    render(
      <HubScreen
        onStartExam={() => {}}
        onOpenReview={handleOpenReview}
      />
    );

    // Click navigation tab in header
    const navBtn = screen.getByTestId('nav-to-review-btn');
    fireEvent.click(navBtn);
    expect(handleOpenReview).toHaveBeenCalledTimes(1);

    // Click quick access card in hub main content
    const quickCardBtn = screen.getByTestId('hub-open-review-btn');
    fireEvent.click(quickCardBtn);
    expect(handleOpenReview).toHaveBeenCalledTimes(2);
  });

  it('navigates from AnalyticsScreen to ReviewScreen via header action button', async () => {
    const handleOpenReview = vi.fn();
    render(
      <AnalyticsScreen
        onReturnHub={() => {}}
        onOpenReview={handleOpenReview}
      />
    );

    const reviewNavBtn = screen.getByTestId('analytics-to-review-btn');
    fireEvent.click(reviewNavBtn);
    expect(handleOpenReview).toHaveBeenCalledTimes(1);
  });

  it('navigates from ResultsScreen to ReviewScreen via dedicated review action button', () => {
    const handleOpenReview = vi.fn();
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={mockQuestions}
        userAnswers={{ 0: '1' }}
        flaggedQuestions={new Set([0])}
        onRetryAll={() => {}}
        onRetryFailed={() => {}}
        onReturnHub={() => {}}
        onOpenReview={handleOpenReview}
      />
    );

    const reviewBtn = screen.getByTestId('results-to-review-btn');
    expect(reviewBtn).toHaveTextContent('Área de Revisão (1 Marcadas)');
    fireEvent.click(reviewBtn);
    expect(handleOpenReview).toHaveBeenCalledTimes(1);
  });
});
