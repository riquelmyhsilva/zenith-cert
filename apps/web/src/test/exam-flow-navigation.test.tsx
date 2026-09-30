import React, { useState, useEffect } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { HubScreen } from '../screens/HubScreen';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import { ExamScreen } from '../screens/ExamScreen';
import {
  getExamDefinition,
  type ExamDefinition,
  type ExamConfig,
  type Question,
} from '@zenith-cert/shared';
import {
  parseExamSlug,
  buildExamUrl,
  resolveRoute,
} from '../lib/navigation';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  type ActiveExamSession,
} from '../lib/sessionStorage';

// Mock useAuth
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'test-e2e-user', displayName: 'Candidato E2E', email: 'e2e@zenith.com' },
    isAdmin: false,
    loading: false,
  }),
}));

// Mock Firebase Firestore & Auth
vi.mock('../lib/firebase', () => ({
  auth: { currentUser: { uid: 'test-e2e-user' } },
  db: {},
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  doc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => null })),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: () => 1723900000000,
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(async () => ({ empty: true, size: 0, forEach: () => {} })),
  addDoc: vi.fn(),
}));

vi.mock('../lib/reviewService', () => ({
  fetchUserReviewItems: vi.fn(async () => []),
  fetchDueReviewCount: vi.fn(async () => 0),
}));

const mockQuestions: Question[] = [
  {
    id: 'dp700-1',
    questionType: 'single_choice',
    certification: 'DP-700',
    topic: 'Ingest and transform data',
    questionText: 'Fabric Data Ingestion Question 1',
    explanation: 'Explanation for fabric ingestion',
    options: [
      { id: 'a', text: 'Option A: Pipeline' },
      { id: 'b', text: 'Option B: Lakehouse' },
    ],
    correctAnswers: ['a'],
  },
  {
    id: 'dp700-2',
    questionType: 'single_choice',
    certification: 'DP-700',
    topic: 'Monitor and optimize data analytics solutions',
    questionText: 'Fabric Monitoring Question 2',
    explanation: 'Explanation for monitoring',
    options: [
      { id: 'a', text: 'Option A: Capacity Metrics' },
      { id: 'b', text: 'Option B: Log Analytics' },
    ],
    correctAnswers: ['a'],
  },
  {
    id: 'dp600-1',
    questionType: 'single_choice',
    certification: 'DP-600',
    topic: 'Prepare and serve data',
    questionText: 'Fabric Analytics Question 1',
    explanation: 'Explanation for DP-600',
    options: [
      { id: 'a', text: 'Option A: Semantic Model' },
      { id: 'b', text: 'Option B: DAX' },
    ],
    correctAnswers: ['a'],
  },
];

/**
 * End-to-End Navigation Test Harness
 * Coordinates HubScreen, ExamDetailScreen, and ExamScreen
 * syncing with window.location and browser history (popstate/pushState).
 */
const ExamFlowHarness: React.FC<{ allQuestions?: Question[] }> = ({
  allQuestions = mockQuestions,
}) => {
  type FlowView = 'hub' | 'exam-detail' | 'exam';

  const [currentView, setCurrentView] = useState<FlowView>(() => {
    const res = resolveRoute(window.location.pathname);
    return res.route === 'exam-detail' && res.examId ? 'exam-detail' : 'hub';
  });

  const [selectedExam, setSelectedExam] = useState<ExamDefinition | null>(() => {
    const res = resolveRoute(window.location.pathname);
    return res.examId ? getExamDefinition(res.examId) || null : null;
  });

  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(
    getActiveExamSession
  );

  const [runningQuestions, setRunningQuestions] = useState<Question[]>([]);
  const [runningConfig, setRunningConfig] = useState<ExamConfig>({
    mode: 'official',
    timeLimitMinutes: 60,
  });

  // Browser History popstate listener
  useEffect(() => {
    const onPopState = () => {
      const res = resolveRoute(window.location.pathname);
      if (res.route === 'exam-detail' && res.examId) {
        const exam = getExamDefinition(res.examId);
        if (exam) {
          setSelectedExam(exam);
          setCurrentView('exam-detail');
          return;
        }
      }
      setSelectedExam(null);
      setCurrentView('hub');
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSelectExam = (exam: ExamDefinition) => {
    const url = buildExamUrl(exam.id);
    window.history.pushState({}, '', url);
    setSelectedExam(exam);
    setCurrentView('exam-detail');
  };

  const handleReturnHub = () => {
    window.history.pushState({}, '', '/simulados');
    setSelectedExam(null);
    setCurrentView('hub');
  };

  const handleStartExam = (config: ExamConfig) => {
    const certQuestions = allQuestions.filter(
      (q) => (q.certification || '').toUpperCase() === config.certification?.toUpperCase()
    );
    const count = config.count || certQuestions.length || 1;
    const selected = certQuestions.slice(0, count);

    const newSession: ActiveExamSession = {
      attemptId: `e2e_attempt_${Date.now()}`,
      questions: selected,
      fullQuestions: selected,
      config,
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [],
      timeSpent: 0,
      timeRemaining: (config.timeLimitMinutes || 0) * 60,
      savedAt: Date.now(),
    };

    saveActiveExamSession(newSession);
    setActiveSession(newSession);
    setRunningQuestions(selected);
    setRunningConfig(config);
    setCurrentView('exam');
  };

  const handleResumeExam = () => {
    const session = getActiveExamSession();
    if (session) {
      setActiveSession(session);
      setRunningQuestions(session.questions);
      setRunningConfig(session.config);
      setCurrentView('exam');
    }
  };

  const handleDiscardSession = () => {
    clearActiveExamSession();
    setActiveSession(null);
  };

  return (
    <div data-testid="exam-flow-container">
      {currentView === 'hub' && (
        <HubScreen
          onSelectExam={handleSelectExam}
          activeSession={activeSession}
          onResumeExam={handleResumeExam}
          onDiscardSession={handleDiscardSession}
          allQuestions={allQuestions}
        />
      )}

      {currentView === 'exam-detail' && selectedExam && (
        <ExamDetailScreen
          exam={selectedExam}
          questions={allQuestions}
          activeSession={activeSession}
          onResumeExam={handleResumeExam}
          onDiscardSession={handleDiscardSession}
          onStartExam={handleStartExam}
          onReturnHub={handleReturnHub}
        />
      )}

      {currentView === 'exam' && (
        <ExamScreen
          questions={runningQuestions}
          fullQuestions={runningQuestions}
          config={runningConfig}
          onExit={handleReturnHub}
          onComplete={vi.fn()}
        />
      )}
    </div>
  );
};

describe('Tier 4: E2E Scenarios for Exam Selection & Navigation Flow', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/simulados');
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('Scenario 1: Direct Landing on /simulados/dp-700 & Study Mode Launch', async () => {
    window.history.pushState({}, '', '/simulados/dp-700');

    render(<ExamFlowHarness />);

    // Directly renders ExamDetailScreen for DP-700
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    expect(screen.getByText('MICROSOFT FABRIC')).toBeInTheDocument();
    expect(screen.getByText('DP-700')).toBeInTheDocument();

    // Verifies official topics breakdown
    expect(screen.getByText('Ingest and transform data')).toBeInTheDocument();

    // Verifies Hub screen header is NOT shown
    expect(screen.queryByText('Simulados de Certificação Cloud')).toBeNull();

    // Launches Study Mode
    const studyBtn = screen.getByTestId('start-study-mode-btn');
    await act(async () => {
      fireEvent.click(studyBtn);
    });

    // Verifies transition into ExamScreen
    expect(screen.getByText('Fabric Data Ingestion Question 1')).toBeInTheDocument();

    // Verifies active session is persisted with study mode config
    const saved = getActiveExamSession();
    expect(saved).not.toBeNull();
    expect(saved?.config.mode).toBe('study');
    expect(saved?.config.certification).toBe('DP-700');
    expect(saved?.config.timeLimitMinutes).toBe(0);
  });

  it('Scenario 2: Hub Card Click -> Dedicated Setup -> Official Simulation Launch', async () => {
    window.history.pushState({}, '', '/simulados');

    render(<ExamFlowHarness />);

    // Hub screen is displayed
    expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();

    // Asserts no direct action buttons on card
    expect(screen.queryByTestId('start-official-exam-btn-dp-700')).toBeNull();

    // Click active DP-700 card
    await act(async () => {
      fireEvent.click(screen.getByTestId('exam-card-dp-700'));
    });

    // Verifies URL pushed to /simulados/dp-700
    expect(window.location.pathname).toBe('/simulados/dp-700');

    // Verifies Dedicated Screen is mounted
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();

    // Start Official Simulation
    const officialBtn = screen.getByTestId('start-official-mode-btn');
    await act(async () => {
      fireEvent.click(officialBtn);
    });

    // Verifies transition to ExamScreen
    expect(screen.getByText('Fabric Data Ingestion Question 1')).toBeInTheDocument();

    // Verifies active session configured for official mode
    const saved = getActiveExamSession();
    expect(saved).not.toBeNull();
    expect(saved?.config.mode).toBe('official');
    expect(saved?.config.timeLimitMinutes).toBe(90);
    expect(saved?.config.certification).toBe('DP-700');
  });

  it('Scenario 3: Bidirectional Navigation & Browser History Sync (Back/Forward)', () => {
    window.history.pushState({}, '', '/simulados');

    render(<ExamFlowHarness />);

    // 1. Select DP-700
    fireEvent.click(screen.getByTestId('exam-card-dp-700'));
    expect(window.location.pathname).toBe('/simulados/dp-700');
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();

    // 2. Return via Return to Hub Button
    fireEvent.click(screen.getByTestId('return-to-hub-btn'));
    expect(window.location.pathname).toBe('/simulados');
    expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();

    // 3. Select DP-600
    fireEvent.click(screen.getByTestId('exam-card-dp-600'));
    expect(window.location.pathname).toBe('/simulados/dp-600');
    expect(screen.getByText('Fabric Analytics Engineer Associate')).toBeInTheDocument();

    // 4. Simulate Browser Back Navigation
    window.history.replaceState({}, '', '/simulados');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    // Returns to HubScreen
    expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();
  });

  it('Scenario 4: Paused DP-700 Session Resumption on Dedicated Screen', async () => {
    // Seed existing paused session
    const pausedSession: ActiveExamSession = {
      attemptId: 'paused_attempt_123',
      questions: [mockQuestions[0], mockQuestions[1]],
      fullQuestions: [mockQuestions[0], mockQuestions[1]],
      config: {
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        count: 45,
      },
      currentIndex: 1,
      userAnswers: { 0: ['a'] },
      flaggedIndices: [0],
      checkedIndices: [],
      navigatedIndices: [0, 1],
      timeSpent: 150,
      timeRemaining: 5250,
      savedAt: Date.now() - 150000,
    };
    saveActiveExamSession(pausedSession);

    window.history.pushState({}, '', '/simulados/dp-700');

    render(<ExamFlowHarness />);

    // Dedicated screen detects active session
    expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
    expect(screen.getByText('SESSÃO PAUSADA')).toBeInTheDocument();
    expect(screen.getByText('02:30')).toBeInTheDocument();

    // Resume session
    const resumeBtn = screen.getByTestId('resume-exam-btn');
    await act(async () => {
      fireEvent.click(resumeBtn);
    });

    // Transitions to ExamScreen and displays resumed question at currentIndex 1
    expect(screen.getByText('Fabric Monitoring Question 2')).toBeInTheDocument();
    expect(screen.getByTestId('exam-exit-button')).toBeInTheDocument();
  });

  it('Scenario 5: Paused Session Discard followed by Custom Simulation Launch', async () => {
    // Seed existing session
    const pausedSession: ActiveExamSession = {
      attemptId: 'discard_target_123',
      questions: [mockQuestions[0]],
      fullQuestions: [mockQuestions[0]],
      config: {
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        count: 45,
      },
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [0],
      timeSpent: 30,
      timeRemaining: 5370,
      savedAt: Date.now(),
    };
    saveActiveExamSession(pausedSession);

    window.history.pushState({}, '', '/simulados/dp-700');

    render(<ExamFlowHarness />);

    expect(screen.getByTestId('resumption-card')).toBeInTheDocument();

    // Discard session
    const discardBtn = screen.getByTestId('discard-session-btn');
    await act(async () => {
      fireEvent.click(discardBtn);
    });

    // Alert disappears and storage is cleared
    expect(screen.queryByTestId('resumption-card')).toBeNull();
    expect(getActiveExamSession()).toBeNull();

    // Configure Custom Mode
    const topicSelect = screen.getByTestId('custom-topic-select');
    const countSelect = screen.getByTestId('custom-count-select');
    const customBtn = screen.getByTestId('start-custom-mode-btn');

    await act(async () => {
      fireEvent.change(topicSelect, { target: { value: 'ingest-and-transform' } });
      fireEvent.change(countSelect, { target: { value: '15' } });
      fireEvent.click(customBtn);
    });

    // Transitions to ExamScreen with custom config
    expect(screen.getByText('Fabric Data Ingestion Question 1')).toBeInTheDocument();
    const newSession = getActiveExamSession();
    expect(newSession?.config.topic).toBe('ingest-and-transform');
    expect(newSession?.config.count).toBe(15);
  });

  it('Scenario 6: URL Slug Resilience (case-insensitivity, trailing slashes, invalid fallback)', async () => {
    // Uppercase URL
    window.history.pushState({}, '', '/simulados/DP-700');
    const { unmount: unmount1 } = render(<ExamFlowHarness />);
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    unmount1();

    // Trailing slash URL
    window.history.pushState({}, '', '/simulados/dp-700/');
    const { unmount: unmount2 } = render(<ExamFlowHarness />);
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    unmount2();

    // Invalid slug falls back to Hub
    window.history.pushState({}, '', '/simulados/unknown-exam-slug-xyz');
    const { unmount: unmount3 } = render(<ExamFlowHarness />);
    expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();
    unmount3();
  });
});
