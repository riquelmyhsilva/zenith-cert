import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../App';
import { clearActiveExamSession } from '../lib/sessionStorage';
import type { Question, ReviewItem } from '@zenith-cert/shared';

const mockQuestions: Question[] = [
  {
    id: 'dp900-1',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'Relational Data',
    questionText: 'Test DP-900 Question 1',
    explanation: 'Explanation 1',
    options: [{ id: 'a', text: 'Opt A' }, { id: 'b', text: 'Opt B' }],
    correctAnswers: ['a'],
  },
  {
    id: 'dp700-1',
    questionType: 'single_choice',
    certification: 'DP-700',
    topic: 'Fabric Ingestion',
    questionText: 'Test Fabric Question 1',
    explanation: 'Explanation Fabric',
    options: [{ id: 'a', text: 'Opt A' }, { id: 'b', text: 'Opt B' }],
    correctAnswers: ['a'],
  },
];

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'scoped-test-user', displayName: 'Scoped Tester', email: 'test@zenith.com' },
    isAdmin: false,
    loading: false,
  }),
}));

vi.mock('../hooks/useQuestions', () => ({
  useQuestions: () => ({
    data: mockQuestions,
    isLoading: false,
  }),
  generateExamSet: (questions: Question[]) => ({
    examQuestions: questions,
    fullQuestions: questions,
  }),
}));

vi.mock('../lib/firebase', () => ({
  auth: { currentUser: { uid: 'scoped-test-user' } },
  db: {},
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  doc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => null })),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(async () => ({ empty: true, size: 0, forEach: () => {} })),
}));

vi.mock('../lib/reviewService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/reviewService')>();
  let mockItems: ReviewItem[] = [];
  return {
    ...actual,
    fetchUserReviewItems: vi.fn(async () => mockItems),
    getLocalReviewItems: vi.fn(() => mockItems),
    saveLocalReviewItems: vi.fn((items: ReviewItem[]) => {
      mockItems = items;
    }),
    toggleReviewFlag: vi.fn(async (item: ReviewItem) => item),
    deleteReviewItem: vi.fn(async () => {}),
  };
});

describe('Exam-scoped Telemetry and Review integration', () => {
  beforeEach(() => {
    localStorage.clear();
    clearActiveExamSession();
    window.history.pushState({}, '', '/');
  });

  afterEach(() => {
    clearActiveExamSession();
    window.history.pushState({}, '', '/');
  });

  it('navigates from ExamDetailScreen to scoped Telemetria and back to exam', async () => {
    render(<App />);

    // Click on DP-900 exam card from Hub
    const dp900Card = screen.getByTestId('exam-card-dp-900');
    fireEvent.click(dp900Card);
    expect(window.location.pathname).toBe('/simulados/dp-900');
    expect(screen.getByText('Azure Data Fundamentals')).toBeInTheDocument();

    // AppHeader inside ExamDetailScreen now has functioning Telemetria button
    const telemetryNavBtn = screen.getByTestId('nav-to-analytics-btn');
    fireEvent.click(telemetryNavBtn);

    // URL is scoped to /telemetria/dp-900
    expect(window.location.pathname).toBe('/telemetria/dp-900');

    // Scoped contextual banner and return button are present
    expect(screen.getByTestId('return-to-exam-btn')).toBeInTheDocument();
    expect(screen.getByText(/Voltar para DP-900/i)).toBeInTheDocument();
    expect(screen.getByText(/PAINEL ANALÍTICO DEDICADO/i)).toBeInTheDocument();

    // Click return to exam button
    const returnBtn = screen.getByTestId('return-to-exam-btn');
    fireEvent.click(returnBtn);

    // Back to ExamDetailScreen
    expect(window.location.pathname).toBe('/simulados/dp-900');
    expect(screen.getByText('Azure Data Fundamentals')).toBeInTheDocument();
  });

  it('navigates from ExamDetailScreen to scoped Revisão and back to exam', async () => {
    render(<App />);

    // Click on DP-700 exam card from Hub
    const dp700Card = screen.getByTestId('exam-card-dp-700');
    fireEvent.click(dp700Card);
    expect(window.location.pathname).toBe('/simulados/dp-700');

    // AppHeader inside ExamDetailScreen has functioning Revisão button (with new name "Revisão")
    const reviewNavBtn = screen.getByTestId('nav-to-review-btn');
    expect(reviewNavBtn).toHaveTextContent('Revisão');
    expect(reviewNavBtn).not.toHaveTextContent('Caderno');
    fireEvent.click(reviewNavBtn);

    // URL is scoped to /revisao/dp-700
    expect(window.location.pathname).toBe('/revisao/dp-700');

    // Scoped contextual badge and return button are present
    expect(screen.getByTestId('return-to-exam-btn')).toBeInTheDocument();
    expect(screen.getByText(/Voltar para DP-700/i)).toBeInTheDocument();
    expect(screen.getByText('PAINEL DE REVISÃO')).toBeInTheDocument();

    // Click return to exam button
    const returnBtn = screen.getByTestId('return-to-exam-btn');
    fireEvent.click(returnBtn);

    // Back to ExamDetailScreen
    expect(window.location.pathname).toBe('/simulados/dp-700');
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  });

  it('navigates from HubScreen to global Telemetria and global Revisão', async () => {
    render(<App />);

    // Click Telemetria from Hub Header
    const telemetryNavBtn = screen.getByTestId('nav-to-analytics-btn');
    fireEvent.click(telemetryNavBtn);
    expect(window.location.pathname).toBe('/telemetria');
    // In global mode, there is no "Voltar para [Exam]" button
    expect(screen.queryByTestId('return-to-exam-btn')).not.toBeInTheDocument();

    // Click Revisão from Analytics Header
    const reviewNavBtn = screen.getByTestId('analytics-to-review-btn');
    fireEvent.click(reviewNavBtn);
    expect(window.location.pathname).toBe('/revisao');
    expect(screen.queryByTestId('return-to-exam-btn')).not.toBeInTheDocument();
  });

  it('supports direct deep linking to /telemetria/dp-900 and /revisao/dp-900', async () => {
    window.history.pushState({}, '', '/telemetria/dp-900');
    const { unmount } = render(<App />);

    expect(screen.getByTestId('return-to-exam-btn')).toBeInTheDocument();
    expect(screen.getByText(/Voltar para DP-900/i)).toBeInTheDocument();

    unmount();

    window.history.pushState({}, '', '/revisao/dp-900');
    render(<App />);

    expect(screen.getByTestId('return-to-exam-btn')).toBeInTheDocument();
    expect(screen.getByText(/Voltar para DP-900/i)).toBeInTheDocument();
  });
});
