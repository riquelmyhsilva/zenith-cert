import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { HubScreen } from '../screens/HubScreen';
import { ExamScreen } from '../screens/ExamScreen';
import { DebugExamSetup } from '../components/ui/DebugExamSetup';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  fetchCloudExamDraft,
  ACTIVE_EXAM_SESSION_KEY,
} from '../lib/sessionStorage';
import * as apiModule from '../lib/api';
import * as sessionStorageModule from '../lib/sessionStorage';
import * as reviewServiceModule from '../lib/reviewService';
import type { Question, ExamConfig } from '@zenith-cert/shared';

// Mock Firebase Auth and DB
vi.mock('../lib/firebase', () => ({
  auth: {
    currentUser: { uid: 'admin-uid-123', email: 'admin@zenith.com' },
  },
  db: {},
  storage: {},
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'admin-uid-123', email: 'admin@zenith.com', emailVerified: true },
    loading: false,
    isAdmin: true,
  }),
}));

const mockQuestions: Question[] = [
  {
    id: 'q-001',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'Qual serviço é um banco de dados relacional PaaS?',
    sourceQuestionNumber: 1,
    needsReview: true,
    verifiedByAdmin: false,
    explanation: 'Azure SQL Database é PaaS.',
    options: [
      { id: 'opt-a', text: 'Azure SQL Database' },
      { id: 'opt-b', text: 'Cosmos DB' },
    ],
    correctAnswers: ['opt-a'],
  },
  {
    id: 'q-002',
    questionType: 'multiple_choice',
    certification: 'DP-900',
    topic: 'analytics workloads',
    questionText: 'Quais componentes fazem parte do Azure Synapse?',
    sourceQuestionNumber: 2,
    needsReview: false,
    verifiedByAdmin: true,
    explanation: 'Synapse SQL e Spark.',
    options: [
      { id: 'opt-a', text: 'Dedicated SQL Pool' },
      { id: 'opt-b', text: 'Apache Spark Pool' },
      { id: 'opt-c', text: 'VMware' },
    ],
    correctAnswers: ['opt-a', 'opt-b'],
  },
  {
    id: 'q-003',
    questionType: 'dropdown',
    certification: 'DP-900',
    topic: 'non-relational data',
    questionText: 'Selecione a consistência do Cosmos DB.',
    sourceQuestionNumber: 3,
    needsReview: true,
    verifiedByAdmin: true,
    explanation: 'Cosmos DB suporta 5 níveis.',
    slots: [{ id: 'slot-1', options: ['Strong', 'Bounded', 'Session'] }],
    correctAnswers: { 'slot-1': 'Strong' },
  },
  {
    id: 'q-004',
    questionType: 'yes_no_grid',
    certification: 'DP-900',
    topic: 'core data concepts',
    questionText: 'Avalie as afirmações sobre OLTP vs OLAP.',
    sourceQuestionNumber: 4,
    // Note: needsReview and verifiedByAdmin are undefined/falsy
    explanation: 'OLTP processa transações.',
    statements: [{ id: 'stmt-1', text: 'OLTP é otimizado para escrita rápida.' }],
    correctAnswers: { 'stmt-1': 'Yes' },
  },
];

describe('Admin Debug Exam Feature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('1. UI Authorization & Entry in HubScreen', () => {
    it('renders the "Simulado de Debug (Admin)" button when isAdmin is true', () => {
      render(
        <HubScreen
          onStartExam={vi.fn()}
          isAdmin={true}
          allQuestions={mockQuestions}
        />
      );

      const debugBtn = screen.getByTestId('start-debug-exam-btn');
      expect(debugBtn).toBeInTheDocument();
      expect(debugBtn).toHaveTextContent('Simulado de Debug (Admin)');
    });

    it('does NOT render the "Simulado de Debug" button when isAdmin is false', () => {
      render(
        <HubScreen
          onStartExam={vi.fn()}
          isAdmin={false}
          allQuestions={mockQuestions}
        />
      );

      expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull();
    });

    it('opens DebugExamSetup dialog when the admin clicks the debug button', () => {
      render(
        <HubScreen
          onStartExam={vi.fn()}
          isAdmin={true}
          allQuestions={mockQuestions}
          onStartDebugExam={vi.fn()}
        />
      );

      const debugBtn = screen.getByTestId('start-debug-exam-btn');
      fireEvent.click(debugBtn);

      expect(screen.getByText('Simulado de Debug')).toBeInTheDocument();
      expect(screen.getByTestId('debug-tab-preset')).toBeInTheDocument();
      expect(screen.getByTestId('debug-tab-manual')).toBeInTheDocument();
    });
  });

  describe('2. DebugExamSetup Configuration Modal', () => {
    it('calculates preset pool and applies needsReview and unverifiedOnly filters', () => {
      const handleStartExam = vi.fn();
      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={handleStartExam}
          allQuestions={mockQuestions}
        />
      );

      // Initially all 4 questions available in full bank
      const presetSelect = screen.getByTestId('debug-preset-select');
      fireEvent.change(presetSelect, { target: { value: 'full-bank' } });

      const summaryBanner = screen.getByTestId('preset-summary-banner');
      expect(summaryBanner).toHaveTextContent('4 questões');

      // Check needsReview filter (q-001, q-003 have needsReview: true)
      const needsReviewCheckbox = screen.getByTestId('filter-needs-review-checkbox');
      fireEvent.click(needsReviewCheckbox);
      expect(screen.getByTestId('preset-summary-banner')).toHaveTextContent('2 questões');

      // Check unverified filter (q-001 has needsReview: true AND verifiedByAdmin: false)
      const unverifiedCheckbox = screen.getByTestId('filter-unverified-checkbox');
      fireEvent.click(unverifiedCheckbox);
      expect(screen.getByTestId('preset-summary-banner')).toHaveTextContent('1 questões');

      // Submit preset configuration
      const submitBtn = screen.getByTestId('start-debug-exam-submit-btn');
      fireEvent.click(submitBtn);

      expect(handleStartExam).toHaveBeenCalledTimes(1);
      const [selectedQuestions, config] = handleStartExam.mock.calls[0];
      expect(selectedQuestions).toHaveLength(1);
      expect(selectedQuestions[0].id).toBe('q-001');
      expect(config.isDebugMode).toBe(true);
    });

    it('supports manual selection with search and selective checkboxes', () => {
      const handleStartExam = vi.fn();
      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={handleStartExam}
          allQuestions={mockQuestions}
        />
      );

      // Switch to manual tab
      const manualTab = screen.getByTestId('debug-tab-manual');
      fireEvent.click(manualTab);

      // Search for Cosmos
      const searchInput = screen.getByTestId('debug-search-input');
      fireEvent.change(searchInput, { target: { value: 'Cosmos' } });

      // Only q-003 and q-001 have Cosmos in options or statement
      expect(screen.getByTestId('debug-question-checkbox-q-003')).toBeInTheDocument();

      // Toggle q-003 checkbox
      const checkboxQ3 = screen.getByTestId('debug-question-checkbox-q-003');
      fireEvent.click(checkboxQ3);

      expect(screen.getByTestId('debug-selected-count')).toHaveTextContent('1 selecionada(s)');

      // Submit manual configuration
      const submitBtn = screen.getByTestId('start-debug-exam-submit-btn');
      fireEvent.click(submitBtn);

      expect(handleStartExam).toHaveBeenCalledTimes(1);
      const [selectedQuestions, config] = handleStartExam.mock.calls[0];
      expect(selectedQuestions).toHaveLength(1);
      expect(selectedQuestions[0].id).toBe('q-003');
      expect(config.isDebugMode).toBe(true);
    });

    it('disables submission and shows error message when 0 questions are selected', () => {
      const handleStartExam = vi.fn();
      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={handleStartExam}
          allQuestions={[]}
        />
      );

      const submitBtn = screen.getByTestId('start-debug-exam-submit-btn');
      expect(submitBtn).toBeDisabled();
      expect(screen.getByTestId('debug-empty-error')).toBeInTheDocument();
    });

    it('filters questions by certification in Preset Mode and allows filtering for DP-900 questions that need review', () => {
      const multiExamQuestions: Question[] = [
        {
          id: 'q-dp900-1',
          questionType: 'single_choice',
          certification: 'DP-900',
          topic: 'relational data',
          explanation: '',
          questionText: 'Questão DP-900 1 (revisão necessária)',
          needsReview: true,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp900-2',
          questionType: 'single_choice',
          certification: 'DP-900',
          topic: 'relational data',
          explanation: '',
          questionText: 'Questão DP-900 2 (ok)',
          needsReview: false,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp900-3',
          questionType: 'single_choice',
          certification: 'DP-900',
          topic: 'analytics workloads',
          explanation: '',
          questionText: 'Questão DP-900 3 (revisão necessária)',
          needsReview: true,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp700-1',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Questão DP-700 1 (revisão necessária)',
          needsReview: true,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp700-2',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Questão DP-700 2 (ok)',
          needsReview: false,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
      ];

      const handleStartExam = vi.fn();
      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={handleStartExam}
          allQuestions={multiExamQuestions}
        />
      );

      // Verify certification selector exists in Preset mode
      const certSelect = screen.getByTestId('debug-certification-select');
      expect(certSelect).toBeInTheDocument();

      // Change certification to DP-900
      fireEvent.change(certSelect, { target: { value: 'DP-900' } });

      const presetSelect = screen.getByTestId('debug-preset-select');
      fireEvent.change(presetSelect, { target: { value: 'full-bank' } });

      // Live banner should show 3 DP-900 questions
      const summaryBanner = screen.getByTestId('preset-summary-banner');
      expect(summaryBanner).toHaveTextContent('3 questões');
      expect(summaryBanner).toHaveTextContent('DP-900');

      // Now activate "Apenas Necessitam Revisão"
      const needsReviewCheckbox = screen.getByTestId('filter-needs-review-checkbox');
      fireEvent.click(needsReviewCheckbox);

      // Banner should now show only the 2 DP-900 questions needing review (q-dp900-1 and q-dp900-3)
      expect(summaryBanner).toHaveTextContent('2 questões');

      // Click submit to start the debug exam
      const submitBtn = screen.getByTestId('start-debug-exam-submit-btn');
      fireEvent.click(submitBtn);

      expect(handleStartExam).toHaveBeenCalledTimes(1);
      const [selectedQuestions, config] = handleStartExam.mock.calls[0];
      expect(selectedQuestions).toHaveLength(2);
      expect(selectedQuestions.map((q: Question) => q.id)).toEqual(['q-dp900-1', 'q-dp900-3']);
      expect(config.certification).toBe('DP-900');
      expect(config.isDebugMode).toBe(true);
    });

    it('filters questions by certification in Manual Mode and displays certification badge for each question', () => {
      const multiExamQuestions: Question[] = [
        {
          id: 'q-dp900-1',
          questionType: 'single_choice',
          certification: 'DP-900',
          topic: 'relational data',
          explanation: '',
          questionText: 'Questão DP-900 1',
          needsReview: true,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp700-1',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Questão DP-700 1',
          needsReview: true,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-dp700-2',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Questão DP-700 2',
          needsReview: false,
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
      ];

      const handleStartExam = vi.fn();
      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={handleStartExam}
          allQuestions={multiExamQuestions}
        />
      );

      // Switch to manual tab
      const manualTab = screen.getByTestId('debug-tab-manual');
      fireEvent.click(manualTab);

      // Verify certification badges exist on question rows
      expect(screen.getByTestId('debug-question-cert-q-dp900-1')).toHaveTextContent('DP-900');
      expect(screen.getByTestId('debug-question-cert-q-dp700-1')).toHaveTextContent('DP-700');

      // Filter by DP-700 in manual mode
      const manualCertSelect = screen.getByTestId('manual-certification-filter');
      fireEvent.change(manualCertSelect, { target: { value: 'DP-700' } });

      // DP-900 question should not be visible anymore
      expect(screen.queryByTestId('debug-question-row-q-dp900-1')).toBeNull();
      // DP-700 questions should be visible
      expect(screen.getByTestId('debug-question-row-q-dp700-1')).toBeInTheDocument();
      expect(screen.getByTestId('debug-question-row-q-dp700-2')).toBeInTheDocument();

      // Check needsReview checkbox in manual mode
      const needsReviewCheckbox = screen.getByRole('checkbox', { name: /needsReview/i });
      fireEvent.click(needsReviewCheckbox);

      // Now only q-dp700-1 should be visible
      expect(screen.getByTestId('debug-question-row-q-dp700-1')).toBeInTheDocument();
      expect(screen.queryByTestId('debug-question-row-q-dp700-2')).toBeNull();

      // Click "Selecionar Visíveis"
      const selectAllBtn = screen.getByTestId('debug-select-all-btn');
      fireEvent.click(selectAllBtn);

      // Submit
      const submitBtn = screen.getByTestId('start-debug-exam-submit-btn');
      fireEvent.click(submitBtn);

      expect(handleStartExam).toHaveBeenCalledTimes(1);
      const [selectedQuestions, config] = handleStartExam.mock.calls[0];
      expect(selectedQuestions).toHaveLength(1);
      expect(selectedQuestions[0].id).toBe('q-dp700-1');
      expect(config.certification).toBe('DP-700');
    });

    it('supports text search by exam name (e.g. DP700 / DP-700) in Manual Mode', () => {
      const multiExamQuestions: Question[] = [
        {
          id: 'q-1',
          questionType: 'single_choice',
          certification: 'DP-900',
          topic: 'relational data',
          explanation: '',
          questionText: 'Conceito relacional genérico',
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
        {
          id: 'q-2',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Conceito de ingestão genérico',
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
      ];

      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={vi.fn()}
          allQuestions={multiExamQuestions}
        />
      );

      fireEvent.click(screen.getByTestId('debug-tab-manual'));

      const searchInput = screen.getByTestId('debug-search-input');
      fireEvent.change(searchInput, { target: { value: 'dp700' } });

      expect(screen.queryByTestId('debug-question-row-q-1')).toBeNull();
      expect(screen.getByTestId('debug-question-row-q-2')).toBeInTheDocument();
    });

    it('synchronizes selected certification between Preset and Manual tabs', () => {
      const multiExamQuestions: Question[] = [
        {
          id: 'q-1',
          questionType: 'single_choice',
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          explanation: '',
          questionText: 'Pergunta Fabric',
          options: [{ id: '1', text: 'A' }, { id: '2', text: 'B' }],
        },
      ];

      render(
        <DebugExamSetup
          isOpen={true}
          onClose={vi.fn()}
          onStartExam={vi.fn()}
          allQuestions={multiExamQuestions}
        />
      );

      // Select DP-700 on preset tab
      const certSelect = screen.getByTestId('debug-certification-select');
      fireEvent.change(certSelect, { target: { value: 'DP-700' } });

      // Switch to manual tab
      fireEvent.click(screen.getByTestId('debug-tab-manual'));

      // manual certification filter should already be DP-700
      const manualCertSelect = screen.getByTestId('manual-certification-filter') as HTMLSelectElement;
      expect(manualCertSelect.value).toBe('DP-700');
    });
  });

  describe('3. ActiveExamSession & sessionStorage isDebugMode handling', () => {
    it('correctly serializes and deserializes isDebugMode in localStorage', () => {
      const debugSession = {
        attemptId: 'debug_123',
        questions: mockQuestions,
        fullQuestions: mockQuestions,
        config: { mode: 'study' as const, timeLimitMinutes: 0, isDebugMode: true },
        isDebugMode: true,
        currentIndex: 0,
        userAnswers: {},
        flaggedIndices: [],
        checkedIndices: [],
        timeSpent: 10,
        timeRemaining: 0,
        savedAt: Date.now(),
      };

      saveActiveExamSession(debugSession);
      const loaded = getActiveExamSession();

      expect(loaded).not.toBeNull();
      expect(loaded?.isDebugMode).toBe(true);
      expect(loaded?.config.isDebugMode).toBe(true);
    });

    it('defaults isDebugMode to false retroactively for old sessions without the flag', () => {
      const legacyRaw = JSON.stringify({
        attemptId: 'legacy_123',
        questions: mockQuestions,
        config: { mode: 'official', timeLimitMinutes: 60 },
        currentIndex: 0,
        userAnswers: {},
        timeSpent: 5,
        timeRemaining: 3600,
        savedAt: Date.now(),
      });
      localStorage.setItem(ACTIVE_EXAM_SESSION_KEY, legacyRaw);

      const loaded = getActiveExamSession();
      expect(loaded).not.toBeNull();
      expect(loaded?.isDebugMode).toBe(false);
    });
  });

  describe('4. ExamScreen Execution & Finish in Debug Mode', () => {
    it('displays the DEBUG badge on ExamScreen and does not submit to backend when finishing', async () => {
      const submitSpy = vi.spyOn(apiModule, 'submitExamAttemptApi');
      const deleteDraftSpy = vi.spyOn(sessionStorageModule, 'deleteCloudExamDraft');
      const saveDraftSpy = vi.spyOn(sessionStorageModule, 'saveCloudExamDraft');
      const syncFlaggedSpy = vi.spyOn(reviewServiceModule, 'syncFlaggedQuestions').mockResolvedValue([]);

      const handleComplete = vi.fn();
      const config: ExamConfig = {
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-900',
        isDebugMode: true,
      };

      render(
        <ExamScreen
          questions={[mockQuestions[0]]}
          fullQuestions={[mockQuestions[0]]}
          config={config}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={handleComplete}
        />
      );

      // Verify Debug Mode Badge
      expect(screen.getByTestId('exam-debug-mode-badge')).toBeInTheDocument();
      expect(screen.getByTestId('exam-debug-mode-badge')).toHaveTextContent('DEBUG');

      // Verify Admin Edit Button is present
      expect(screen.getByTestId('admin-edit-question-button')).toBeInTheDocument();

      // Trigger finish exam via window.confirm
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const finishBtn = screen.getByTestId('finish-exam-btn');
      fireEvent.click(finishBtn);

      await waitFor(() => {
        expect(handleComplete).toHaveBeenCalledTimes(1);
      });

      // Crucial assertion: submitExamAttemptApi was NEVER called
      expect(submitSpy).not.toHaveBeenCalled();

      // Cloud draft was never touched
      expect(deleteDraftSpy).not.toHaveBeenCalled();
      expect(saveDraftSpy).not.toHaveBeenCalled();

      // Local storage was cleared
      expect(getActiveExamSession()).toBeNull();
    });

    it('preserves normal flow when isDebugMode is false (calls submitExamAttemptApi)', async () => {
      const mockAttemptResult = {
        attempt: {
          id: 'attempt-normal-1',
          certification: 'DP-900',
          mode: 'official' as const,
          totalQuestions: 1,
          correctCount: 1,
          scorePercentage: 100,
          scaledScore: 1000,
          passed: true,
          timeSpentSeconds: 45,
          topicBreakdown: {},
        },
        solvedQuestions: [mockQuestions[0]],
      };

      const submitSpy = vi.spyOn(apiModule, 'submitExamAttemptApi').mockResolvedValue(mockAttemptResult as any);
      vi.spyOn(sessionStorageModule, 'deleteCloudExamDraft').mockResolvedValue();

      const handleComplete = vi.fn();
      const normalConfig: ExamConfig = {
        mode: 'official',
        timeLimitMinutes: 60,
        certification: 'DP-900',
        isDebugMode: false,
      };

      render(
        <ExamScreen
          questions={[mockQuestions[0]]}
          fullQuestions={[mockQuestions[0]]}
          config={normalConfig}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={handleComplete}
        />
      );

      expect(screen.queryByTestId('exam-debug-mode-badge')).toBeNull();

      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const finishBtn = screen.getByTestId('finish-exam-btn');
      fireEvent.click(finishBtn);

      await waitFor(() => {
        expect(submitSpy).toHaveBeenCalledTimes(1);
        expect(handleComplete).toHaveBeenCalledTimes(1);
      });
    });
  });
});
