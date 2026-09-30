import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { ExamScreen } from '../screens/ExamScreen';
import * as apiModule from '../lib/api';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  ACTIVE_EXAM_SESSION_KEY,
  type ActiveExamSession,
} from '../lib/sessionStorage';
import type { SingleChoiceQuestion, ExamConfig, ExamAttempt } from '@zenith-cert/shared';

// Mock auth module
vi.mock('../lib/firebase', () => ({
  auth: {
    currentUser: { uid: 'student-test-uid', email: 'student@zenith.cert' },
  },
  db: {},
}));

// Mock Firestore
vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 1723900000000),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(async () => ({ empty: true, size: 0, forEach: () => {} })),
  addDoc: vi.fn(),
}));

const mockQuestions: SingleChoiceQuestion[] = [
  {
    id: 'q-id-1',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'Qual serviço é um banco relacional gerenciado no Azure?',
    explanation: 'Azure SQL Database é PaaS.',
    options: [
      { id: 'opt-a', text: 'Azure SQL Database' },
      { id: 'opt-b', text: 'Azure Cosmos DB' },
    ],
    correctAnswers: ['opt-a'],
  },
];

const mockConfig: ExamConfig = {
  mode: 'official',
  timeLimitMinutes: 60,
  certification: 'DP-900',
};

describe('Exam Submission Idempotency and Race Condition Protection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(window, 'confirm').mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prevents multiple API submissions on rapid double-click of Finalizar simulado', async () => {
    const mockAttempt: ExamAttempt = {
      id: 'attempt-uuid-123',
      attemptId: 'attempt-uuid-123',
      userId: 'student-test-uid',
      certification: 'DP-900',
      mode: 'official',
      totalQuestions: 1,
      correctCount: 1,
      scorePercentage: 100,
      scaledScore: 1000,
      passed: true,
      timeSpentSeconds: 15,
      topicBreakdown: {},
    };

    let apiResolve: (val: any) => void;
    const pendingPromise = new Promise((resolve) => {
      apiResolve = resolve;
    });

    const submitSpy = vi.spyOn(apiModule, 'submitExamAttemptApi').mockImplementation(() => {
      return pendingPromise as any;
    });

    const onComplete = vi.fn();
    const onExit = vi.fn();

    // Initial session with attemptId
    const initialSession: ActiveExamSession = {
      attemptId: 'attempt-uuid-123',
      questions: mockQuestions,
      fullQuestions: mockQuestions,
      config: mockConfig,
      currentIndex: 0,
      userAnswers: { 0: 'opt-a' },
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [0],
      timeSpent: 10,
      timeRemaining: 3500,
      savedAt: Date.now(),
    };
    saveActiveExamSession(initialSession);

    render(
      <ExamScreen
        questions={mockQuestions}
        fullQuestions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={onComplete}
      />
    );

    const finishButton = screen.getByRole('button', { name: /finalizar simulado/i });
    expect(finishButton).toBeInTheDocument();

    // First click
    fireEvent.click(finishButton);
    // Rapid second click
    fireEvent.click(finishButton);
    // Rapid third click
    fireEvent.click(finishButton);

    // Only 1 API call should have been initiated
    expect(submitSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        attemptId: 'attempt-uuid-123',
        userAnswers: { 0: 'opt-a' },
      })
    );

    // Button should be disabled with loading text
    expect(screen.getByRole('button', { name: /finalizando/i })).toBeDisabled();

    // Resolve API call
    await act(async () => {
      apiResolve({ attempt: mockAttempt, solvedQuestions: mockQuestions });
    });

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    // Local storage should be cleaned only after success
    expect(getActiveExamSession()).toBeNull();
  });

  it('prevents race conditions when timer expires while user manually clicks finish', async () => {
    vi.useFakeTimers();

    const mockAttempt: ExamAttempt = {
      id: 'attempt-timer-456',
      attemptId: 'attempt-timer-456',
      userId: 'student-test-uid',
      certification: 'DP-900',
      mode: 'official',
      totalQuestions: 1,
      correctCount: 1,
      scorePercentage: 100,
      scaledScore: 1000,
      passed: true,
      timeSpentSeconds: 3600,
      topicBreakdown: {},
    };

    const submitSpy = vi.spyOn(apiModule, 'submitExamAttemptApi').mockResolvedValue({
      attempt: mockAttempt,
      solvedQuestions: mockQuestions,
    });

    const onComplete = vi.fn();
    const onExit = vi.fn();

    const timedConfig: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 1,
      certification: 'DP-900',
    };

    const sessionWith1sRemaining: ActiveExamSession = {
      attemptId: 'attempt-timer-456',
      questions: mockQuestions,
      fullQuestions: mockQuestions,
      config: timedConfig,
      currentIndex: 0,
      userAnswers: { 0: 'opt-a' },
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [0],
      timeSpent: 59,
      timeRemaining: 1,
      savedAt: Date.now(),
    };
    saveActiveExamSession(sessionWith1sRemaining);

    render(
      <ExamScreen
        questions={mockQuestions}
        fullQuestions={mockQuestions}
        config={timedConfig}
        onExit={onExit}
        onComplete={onComplete}
      />
    );

    const finishButton = screen.getByRole('button', { name: /finalizar simulado/i });

    // User clicks finish at the exact moment timer ticks
    fireEvent.click(finishButton);

    // Advance timers by 1 second to trigger timer expiration simultaneously
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    // Check that submitExamAttemptApi was called strictly once
    expect(submitSpy).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('preserves draft and attemptId when network fails, releasing lock for retry with the same attemptId', async () => {
    let callCount = 0;
    const submitSpy = vi.spyOn(apiModule, 'submitExamAttemptApi').mockImplementation(async (payload) => {
      callCount++;
      if (callCount === 1) {
        throw new Error('Network timeout / offline');
      }
      return {
        attempt: {
          id: payload.attemptId || 'attempt-fail-789',
          attemptId: payload.attemptId || 'attempt-fail-789',
          userId: 'student-test-uid',
          certification: 'DP-900',
          mode: 'official',
          totalQuestions: 1,
          correctCount: 1,
          scorePercentage: 100,
          scaledScore: 1000,
          passed: true,
          timeSpentSeconds: 20,
          topicBreakdown: {},
        },
        solvedQuestions: mockQuestions,
      };
    });

    const onComplete = vi.fn();
    const onExit = vi.fn();

    const activeSession: ActiveExamSession = {
      attemptId: 'attempt-fail-789',
      questions: mockQuestions,
      fullQuestions: mockQuestions,
      config: mockConfig,
      currentIndex: 0,
      userAnswers: { 0: 'opt-a' },
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [0],
      timeSpent: 20,
      timeRemaining: 3400,
      savedAt: Date.now(),
    };
    saveActiveExamSession(activeSession);

    render(
      <ExamScreen
        questions={mockQuestions}
        fullQuestions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={onComplete}
      />
    );

    const finishButton = screen.getByRole('button', { name: /finalizar simulado/i });

    // 1st attempt -> Network failure
    await act(async () => {
      fireEvent.click(finishButton);
    });

    // onComplete should NOT have been called
    expect(onComplete).not.toHaveBeenCalled();

    // Session draft MUST still exist in storage with the exact same attemptId and answers
    const savedDraft = getActiveExamSession();
    expect(savedDraft).not.toBeNull();
    expect(savedDraft?.attemptId).toBe('attempt-fail-789');
    expect(savedDraft?.userAnswers).toEqual({ 0: 'opt-a' });

    // Lock was released -> Button is active again
    expect(screen.getByRole('button', { name: /finalizar simulado/i })).not.toBeDisabled();

    // 2nd attempt (Retry) -> Network restored, succeeds with same attemptId
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /finalizar simulado/i }));
    });

    expect(submitSpy).toHaveBeenCalledTimes(2);
    expect(submitSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        attemptId: 'attempt-fail-789',
        userAnswers: { 0: 'opt-a' },
      })
    );

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    // Session draft cleaned only after successful retry
    expect(getActiveExamSession()).toBeNull();
  });
});
