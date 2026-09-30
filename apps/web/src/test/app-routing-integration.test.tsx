import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { App } from '../App';
import { clearActiveExamSession } from '../lib/sessionStorage';
import type { Question } from '@zenith-cert/shared';

const mockQuestions: Question[] = [
  {
    id: 'dp700-1',
    questionType: 'single_choice',
    certification: 'DP-700',
    topic: 'Ingest and transform data',
    questionText: 'Test Fabric Question 1',
    explanation: 'Explanation 1',
    options: [{ id: 'a', text: 'Opt A' }, { id: 'b', text: 'Opt B' }],
    correctAnswers: ['a'],
  },
  {
    id: 'dp700-2',
    questionType: 'single_choice',
    certification: 'DP-700',
    topic: 'Monitor and optimize data analytics solutions',
    questionText: 'Test Fabric Question 2',
    explanation: 'Explanation 2',
    options: [{ id: 'a', text: 'Opt A' }, { id: 'b', text: 'Opt B' }],
    correctAnswers: ['a'],
  },
];

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'user-app-test', displayName: 'App Tester', email: 'test@zenith.com' },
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
  auth: { currentUser: { uid: 'user-app-test' } },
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

vi.mock('../lib/reviewService', () => ({
  fetchUserReviewItems: vi.fn(async () => []),
}));

describe('App Level Routing & Navigation Integration', () => {
  beforeEach(() => {
    clearActiveExamSession();
    window.history.pushState({}, '', '/');
  });

  afterEach(() => {
    clearActiveExamSession();
    window.history.pushState({}, '', '/');
  });

  it('renders HubScreen by default, navigates to ExamDetailScreen on card click, and supports Back button', async () => {
    render(<App />);

    // Hub is shown
    expect(screen.getByText(/Simulados de Certificação Cloud/i)).toBeInTheDocument();
    const dp700Card = screen.getByTestId('exam-card-dp-700');
    expect(dp700Card).toBeInTheDocument();

    // Click card to navigate to DP-700
    fireEvent.click(dp700Card);

    // URL is updated to /simulados/dp-700
    expect(window.location.pathname).toBe('/simulados/dp-700');

    // ExamDetailScreen is rendered
    expect(screen.getByRole('button', { name: /Voltar para Simulados/i })).toBeInTheDocument();
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    expect(screen.getByText('Modo Simulado Oficial')).toBeInTheDocument();
    expect(screen.getByText('Modo Prática / Estudo')).toBeInTheDocument();
    expect(screen.getByText('Modo Personalizado')).toBeInTheDocument();

    // Click return button
    const backBtn = screen.getByRole('button', { name: /Voltar para Simulados/i });
    fireEvent.click(backBtn);

    // Returned to HubScreen
    expect(window.location.pathname).toBe('/simulados');
    expect(screen.getByText(/Simulados de Certificação Cloud/i)).toBeInTheDocument();
  });

  it('supports direct URL deep-linking to /simulados/dp-700', async () => {
    window.history.pushState({}, '', '/simulados/dp-700');

    render(<App />);

    // Directly renders ExamDetailScreen
    expect(screen.getByRole('button', { name: /Voltar para Simulados/i })).toBeInTheDocument();
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  });

  it('handles browser popstate back/forward transitions', async () => {
    render(<App />);

    const dp700Card = screen.getByTestId('exam-card-dp-700');
    fireEvent.click(dp700Card);
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();

    // Simulate browser Back button
    act(() => {
      window.history.pushState({}, '', '/simulados');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(screen.getByText(/Simulados de Certificação Cloud/i)).toBeInTheDocument();
  });
});
