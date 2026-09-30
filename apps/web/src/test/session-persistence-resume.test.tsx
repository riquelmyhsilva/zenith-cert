import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HubScreen } from '../screens/HubScreen';
import { OverwriteSessionModal } from '../components/ui/OverwriteSessionModal';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  hasActiveExamSession,
  saveCloudExamDraft,
  fetchCloudExamDraft,
  deleteCloudExamDraft,
  type ActiveExamSession,
  ACTIVE_EXAM_SESSION_KEY,
} from '../lib/sessionStorage';
import type { SingleChoiceQuestion, ExamConfig } from '@zenith-cert/shared';

// Mock auth hook
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'user-123', displayName: 'Estudante Azure', email: 'user@zenith.com' },
    isAdmin: false,
    loading: false,
  }),
}));

// Mock Firestore methods for cloud draft operations
vi.mock('firebase/firestore', () => {
  let inMemoryCloudDrafts: Record<string, any> = {};
  return {
    getFirestore: vi.fn(() => ({})),
    doc: (_db: any, col: string, id: string) => ({ col, id }),
    getDoc: vi.fn(async (ref: { col: string; id: string }) => {
      const data = inMemoryCloudDrafts[`${ref.col}/${ref.id}`];
      return {
        exists: () => !!data,
        data: () => data,
      };
    }),
    setDoc: vi.fn(async (ref: { col: string; id: string }, data: any) => {
      inMemoryCloudDrafts[`${ref.col}/${ref.id}`] = data;
    }),
    deleteDoc: vi.fn(async (ref: { col: string; id: string }) => {
      delete inMemoryCloudDrafts[`${ref.col}/${ref.id}`];
    }),
    serverTimestamp: () => 1723900000000,
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    getDocs: vi.fn(async () => ({ empty: true, size: 0, forEach: () => {} })),
    addDoc: vi.fn(),
  };
});

const mockQuestions: SingleChoiceQuestion[] = [
  {
    id: 'q-1',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'Questão 1: Banco relacional',
    explanation: 'Explicação 1',
    options: [
      { id: 'opt-1a', text: 'Opção 1A' },
      { id: 'opt-1b', text: 'Opção 1B' },
    ],
    correctAnswers: ['opt-1a'],
  },
  {
    id: 'q-2',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'non-relational data',
    questionText: 'Questão 2: Armazenamento NoSQL',
    explanation: 'Explicação 2',
    options: [
      { id: 'opt-2a', text: 'Opção 2A' },
      { id: 'opt-2b', text: 'Opção 2B' },
    ],
    correctAnswers: ['opt-2a'],
  },
];

const mockConfig: ExamConfig = {
  mode: 'official',
  timeLimitMinutes: 60,
  certification: 'DP-900',
};

const mockActiveSession: ActiveExamSession = {
  questions: mockQuestions,
  fullQuestions: mockQuestions,
  config: mockConfig,
  currentIndex: 1,
  userAnswers: { 0: 'opt-1a' },
  flaggedIndices: [0],
  checkedIndices: [],
  timeSpent: 150,
  timeRemaining: 3450,
  savedAt: 1723900000000,
};

describe('ActiveExamSession Storage Helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('saves and retrieves an active exam session from storage', () => {
    expect(hasActiveExamSession()).toBe(false);
    expect(getActiveExamSession()).toBeNull();

    saveActiveExamSession(mockActiveSession);

    expect(hasActiveExamSession()).toBe(true);
    const retrieved = getActiveExamSession();
    expect(retrieved).not.toBeNull();
    expect(retrieved?.currentIndex).toBe(1);
    expect(retrieved?.userAnswers).toEqual({ 0: 'opt-1a' });
    expect(retrieved?.questions.length).toBe(2);
  });

  it('clears active session cleanly', () => {
    saveActiveExamSession(mockActiveSession);
    expect(hasActiveExamSession()).toBe(true);

    clearActiveExamSession();
    expect(hasActiveExamSession()).toBe(false);
    expect(getActiveExamSession()).toBeNull();
  });

  it('handles corrupted storage data gracefully', () => {
    localStorage.setItem(ACTIVE_EXAM_SESSION_KEY, 'invalid json {[');
    expect(getActiveExamSession()).toBeNull();
    expect(hasActiveExamSession()).toBe(false);
  });
});

describe('Cloud Firestore Draft Sync (exam_drafts)', () => {
  const testUserId = 'user-cloud-456';

  it('saves, fetches, and deletes exam drafts from Cloud Firestore', async () => {
    // Initial fetch should be null
    const initial = await fetchCloudExamDraft(testUserId);
    expect(initial).toBeNull();

    // Save draft to cloud
    await saveCloudExamDraft(testUserId, mockActiveSession);

    // Fetch saved cloud draft
    const cloudDraft = await fetchCloudExamDraft(testUserId);
    expect(cloudDraft).not.toBeNull();
    expect(cloudDraft?.currentIndex).toBe(1);
    expect(cloudDraft?.userAnswers).toEqual({ 0: 'opt-1a' });
    expect(cloudDraft?.questions.length).toBe(2);
    expect(cloudDraft?.config.certification).toBe('DP-900');

    // Delete cloud draft
    await deleteCloudExamDraft(testUserId);
    const afterDelete = await fetchCloudExamDraft(testUserId);
    expect(afterDelete).toBeNull();
  });
});

describe('HubScreen Resumption Banner', () => {
  it('does not render resumption banner when activeSession is null', () => {
    render(<HubScreen onStartExam={vi.fn()} activeSession={null} />);

    expect(screen.queryByTestId('resumption-card')).toBeNull();
    expect(screen.queryByText(/Sessão Pausada/i)).toBeNull();
    expect(screen.getByText('EXAMES DISPONÍVEIS')).toBeInTheDocument();
  });

  it('renders resumption banner with progress metrics, time and mode when activeSession is present', () => {
    const onResume = vi.fn();
    const onDiscard = vi.fn();

    render(
      <HubScreen
        onStartExam={vi.fn()}
        activeSession={mockActiveSession}
        onResumeExam={onResume}
        onDiscardSession={onDiscard}
      />
    );

    const banner = screen.getByTestId('resumption-card');
    expect(banner).toBeInTheDocument();
    expect(screen.getByText(/SESSÃO PAUSADA/i)).toBeInTheDocument();
    expect(screen.getByText(/1 de 2 questões respondidas \(50%\)/i)).toBeInTheDocument();
    expect(screen.getByText('Tempo:')).toBeInTheDocument();
    expect(screen.getByText('02:30')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument(); // Flagged count

    // Test Resume click
    const resumeBtn = screen.getByTestId('resume-exam-btn');
    fireEvent.click(resumeBtn);
    expect(onResume).toHaveBeenCalledTimes(1);

    // Test Discard click
    const discardBtn = screen.getByTestId('discard-session-btn');
    fireEvent.click(discardBtn);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });
});

describe('OverwriteSessionModal Component', () => {
  it('renders modal with active session summary and warning options', () => {
    const onConfirmOverwrite = vi.fn();
    const onResumeExisting = vi.fn();
    const onClose = vi.fn();

    render(
      <OverwriteSessionModal
        isOpen={true}
        onClose={onClose}
        onConfirmOverwrite={onConfirmOverwrite}
        onResumeExisting={onResumeExisting}
        activeSession={mockActiveSession}
      />
    );

    expect(screen.getByText('Simulado em Andamento Identificado')).toBeInTheDocument();
    expect(screen.getByText(/descartar permanentemente/i)).toBeInTheDocument();
    expect(screen.getByText('1 / 2 (50%)')).toBeInTheDocument();
    expect(screen.getByTestId('overwrite-modal-resume-btn')).toBeInTheDocument();
    expect(screen.getByTestId('overwrite-modal-confirm-btn')).toBeInTheDocument();
    expect(screen.getByTestId('overwrite-modal-cancel-btn')).toBeInTheDocument();
  });

  it('triggers onResumeExisting when clicking "Retomar Sessão Anterior"', () => {
    const onConfirmOverwrite = vi.fn();
    const onResumeExisting = vi.fn();
    const onClose = vi.fn();

    render(
      <OverwriteSessionModal
        isOpen={true}
        onClose={onClose}
        onConfirmOverwrite={onConfirmOverwrite}
        onResumeExisting={onResumeExisting}
        activeSession={mockActiveSession}
      />
    );

    fireEvent.click(screen.getByTestId('overwrite-modal-resume-btn'));
    expect(onResumeExisting).toHaveBeenCalledTimes(1);
    expect(onConfirmOverwrite).not.toHaveBeenCalled();
  });

  it('triggers onConfirmOverwrite when clicking "Substituir e Iniciar Novo Simulado"', () => {
    const onConfirmOverwrite = vi.fn();
    const onResumeExisting = vi.fn();
    const onClose = vi.fn();

    render(
      <OverwriteSessionModal
        isOpen={true}
        onClose={onClose}
        onConfirmOverwrite={onConfirmOverwrite}
        onResumeExisting={onResumeExisting}
        activeSession={mockActiveSession}
      />
    );

    fireEvent.click(screen.getByTestId('overwrite-modal-confirm-btn'));
    expect(onConfirmOverwrite).toHaveBeenCalledTimes(1);
    expect(onResumeExisting).not.toHaveBeenCalled();
  });

  it('triggers onClose when clicking "Cancelar"', () => {
    const onConfirmOverwrite = vi.fn();
    const onResumeExisting = vi.fn();
    const onClose = vi.fn();

    render(
      <OverwriteSessionModal
        isOpen={true}
        onClose={onClose}
        onConfirmOverwrite={onConfirmOverwrite}
        onResumeExisting={onResumeExisting}
        activeSession={mockActiveSession}
      />
    );

    fireEvent.click(screen.getByTestId('overwrite-modal-cancel-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirmOverwrite).not.toHaveBeenCalled();
    expect(onResumeExisting).not.toHaveBeenCalled();
  });
});
