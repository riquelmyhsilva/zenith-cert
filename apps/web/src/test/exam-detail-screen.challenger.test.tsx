import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import { getExamDefinition, EXAMS_REGISTRY, type Question, type ExamDefinition } from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';

describe('Challenger 1: Empirical Verification & Adversarial Stress Tests for ExamDetailScreen', () => {
  const dp700 = getExamDefinition('DP-700')!;
  const dp900 = getExamDefinition('DP-900')!;
  const az900 = getExamDefinition('AZ-900')!;

  const sampleQuestions: Question[] = [
    {
      id: 'q1',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Q1',
      explanation: 'E1',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'q2',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Q2',
      explanation: 'E2',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'q3',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Monitor and optimize data analytics solutions',
      questionText: 'Q3',
      explanation: 'E3',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
    },
  ];

  const createActiveSession = (overrides?: Partial<ActiveExamSession>): ActiveExamSession => ({
    currentIndex: 0,
    userAnswers: { 0: ['a'] },
    flaggedIndices: [0],
    checkedIndices: [0],
    timeSpent: 125, // 02:05
    timeRemaining: 5275,
    savedAt: Date.now(),
    questions: [sampleQuestions[0], sampleQuestions[1]],
    fullQuestions: [sampleQuestions[0], sampleQuestions[1]],
    config: {
      mode: 'official',
      timeLimitMinutes: 90,
      certification: 'DP-700',
      count: 45,
    },
    ...overrides,
  });

  // =========================================================================
  // 1. Return Navigation Button Verification
  // =========================================================================
  describe('1. Return Navigation Button (`return-to-hub-btn`)', () => {
    it('EMP-RET-01: clicking return-to-hub-btn invokes onReturnHub callback exactly once', () => {
      const onReturnHub = vi.fn();
      const onStartExam = vi.fn();

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={onStartExam}
          onReturnHub={onReturnHub}
        />
      );

      const returnBtn = screen.getByTestId('return-to-hub-btn');
      expect(returnBtn).toBeInTheDocument();

      fireEvent.click(returnBtn);

      expect(onReturnHub).toHaveBeenCalledTimes(1);
      expect(onStartExam).not.toHaveBeenCalled();
    });

    it('EMP-RET-02: return-to-hub-btn works for coming_soon exams as well', () => {
      const onReturnHub = vi.fn();

      render(
        <ExamDetailScreen
          exam={az900}
          onStartExam={vi.fn()}
          onReturnHub={onReturnHub}
        />
      );

      const returnBtn = screen.getByTestId('return-to-hub-btn');
      fireEvent.click(returnBtn);

      expect(onReturnHub).toHaveBeenCalledTimes(1);
    });

    it('EMP-RET-03: AppHeader simulados navigation also triggers onReturnHub', () => {
      const onReturnHub = vi.fn();

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={vi.fn()}
          onReturnHub={onReturnHub}
        />
      );

      // AppHeader has a Simulados nav button
      const simuladosNav = screen.getByRole('button', { name: /Simulados/i });
      fireEvent.click(simuladosNav);

      expect(onReturnHub).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // 2. Execution Modes & Payload Verification
  // =========================================================================
  describe('2. Execution Modes Triggering & Payloads', () => {
    describe('2.1 Modo Oficial', () => {
      it('EMP-MOD-01: official mode triggers onStartExam with exact official parameters for DP-700', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        const officialBtn = screen.getByTestId('start-official-mode-btn');
        fireEvent.click(officialBtn);

        expect(onStartExam).toHaveBeenCalledTimes(1);
        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'official',
          timeLimitMinutes: dp700.officialConfig.timeLimitMinutes, // 90
          count: dp700.officialConfig.questionCount, // 45
          certification: dp700.id, // 'DP-700'
        });
      });

      it('EMP-MOD-02: official mode triggers onStartExam with exact official parameters for DP-900', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp900}
            questions={[]}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        const officialBtn = screen.getByTestId('start-official-mode-btn');
        fireEvent.click(officialBtn);

        expect(onStartExam).toHaveBeenCalledTimes(1);
        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'official',
          timeLimitMinutes: 60,
          count: 40,
          certification: 'DP-900',
        });
      });
    });

    describe('2.2 Modo Prática / Estudo', () => {
      it('EMP-MOD-03: study mode triggers onStartExam with untimed config (timeLimitMinutes: 0) and official count', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        const studyBtn = screen.getByTestId('start-study-mode-btn');
        fireEvent.click(studyBtn);

        expect(onStartExam).toHaveBeenCalledTimes(1);
        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          count: dp700.officialConfig.questionCount, // 45
          certification: 'DP-700',
        });
      });

      it('EMP-MOD-04: study mode for DP-900 passes timeLimitMinutes: 0 and count: 40', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp900}
            questions={[]}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        const studyBtn = screen.getByTestId('start-study-mode-btn');
        fireEvent.click(studyBtn);

        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          count: 40,
          certification: 'DP-900',
        });
      });
    });

    describe('2.3 Modo Personalizado', () => {
      it('EMP-MOD-05: custom mode with default options (all domains, default count 45, study mode)', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        const customBtn = screen.getByTestId('start-custom-mode-btn');
        fireEvent.click(customBtn);

        expect(onStartExam).toHaveBeenCalledTimes(1);
        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          certification: 'DP-700',
          topic: null,
          count: 45,
        });
      });

      it('EMP-MOD-06: custom mode with specific topic and count 15', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        fireEvent.change(screen.getByTestId('custom-topic-select'), {
          target: { value: 'ingest-and-transform' },
        });
        fireEvent.change(screen.getByTestId('custom-count-select'), {
          target: { value: '15' },
        });

        fireEvent.click(screen.getByTestId('start-custom-mode-btn'));

        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          count: 15,
        });
      });

      it('EMP-MOD-07: custom mode with official timed simulation option passes exam official timeLimitMinutes', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        fireEvent.change(screen.getByTestId('custom-mode-select'), {
          target: { value: 'official' },
        });
        fireEvent.change(screen.getByTestId('custom-count-select'), {
          target: { value: '30' },
        });

        fireEvent.click(screen.getByTestId('start-custom-mode-btn'));

        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'official',
          timeLimitMinutes: 90,
          certification: 'DP-700',
          topic: null,
          count: 30,
        });
      });

      it('EMP-MOD-08: custom mode with "all" questions calculates domain count correctly when specific topic selected', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        // sampleQuestions has 2 questions matching 'ingest-and-transform'
        fireEvent.change(screen.getByTestId('custom-topic-select'), {
          target: { value: 'ingest-and-transform' },
        });
        fireEvent.change(screen.getByTestId('custom-count-select'), {
          target: { value: 'all' },
        });

        fireEvent.click(screen.getByTestId('start-custom-mode-btn'));

        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          certification: 'DP-700',
          topic: 'ingest-and-transform',
          count: 2,
        });
      });

      it('EMP-MOD-09: custom mode with "all" questions and "all" domains passes total available bank count', () => {
        const onStartExam = vi.fn();

        render(
          <ExamDetailScreen
            exam={dp700}
            questions={sampleQuestions}
            onStartExam={onStartExam}
            onReturnHub={vi.fn()}
          />
        );

        fireEvent.change(screen.getByTestId('custom-topic-select'), {
          target: { value: 'all' },
        });
        fireEvent.change(screen.getByTestId('custom-count-select'), {
          target: { value: 'all' },
        });

        fireEvent.click(screen.getByTestId('start-custom-mode-btn'));

        // 3 questions in sampleQuestions match DP-700
        expect(onStartExam).toHaveBeenCalledWith({
          mode: 'study',
          timeLimitMinutes: 0,
          certification: 'DP-700',
          topic: null,
          count: 3,
        });
      });
    });
  });

  // =========================================================================
  // 3. Active Session Alert Actions Verification
  // =========================================================================
  describe('3. Active Session Alert Actions (`resume-exam-btn` & `discard-session-btn`)', () => {
    it('EMP-SES-01: clicking resume-exam-btn calls onResumeExam and does NOT call onStartExam or onDiscardSession', () => {
      const onResumeExam = vi.fn();
      const onDiscardSession = vi.fn();
      const onStartExam = vi.fn();

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={createActiveSession()}
          onResumeExam={onResumeExam}
          onDiscardSession={onDiscardSession}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const resumeBtn = screen.getByTestId('resume-exam-btn');
      expect(resumeBtn).toBeInTheDocument();

      fireEvent.click(resumeBtn);

      expect(onResumeExam).toHaveBeenCalledTimes(1);
      expect(onDiscardSession).not.toHaveBeenCalled();
      expect(onStartExam).not.toHaveBeenCalled();
    });

    it('EMP-SES-02: clicking discard-session-btn calls onDiscardSession and does NOT call onResumeExam or onStartExam', () => {
      const onResumeExam = vi.fn();
      const onDiscardSession = vi.fn();
      const onStartExam = vi.fn();

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={createActiveSession()}
          onResumeExam={onResumeExam}
          onDiscardSession={onDiscardSession}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const discardBtn = screen.getByTestId('discard-session-btn');
      expect(discardBtn).toBeInTheDocument();

      fireEvent.click(discardBtn);

      expect(onDiscardSession).toHaveBeenCalledTimes(1);
      expect(onResumeExam).not.toHaveBeenCalled();
      expect(onStartExam).not.toHaveBeenCalled();
    });

    it('EMP-SES-03: case-insensitivity in certification matching (e.g. "dp-700" matches "DP-700")', () => {
      const lowerCaseSession = createActiveSession({
        config: {
          mode: 'official',
          timeLimitMinutes: 90,
          certification: 'dp-700',
          count: 45,
        },
      });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={lowerCaseSession}
          onResumeExam={vi.fn()}
          onDiscardSession={vi.fn()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
    });

    it('EMP-SES-04: whitespace trimming in certification matching (e.g. " DP-700 " matches "DP-700")', () => {
      const paddedSession = createActiveSession({
        config: {
          mode: 'official',
          timeLimitMinutes: 90,
          certification: ' DP-700 ',
          count: 45,
        },
      });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={paddedSession}
          onResumeExam={vi.fn()}
          onDiscardSession={vi.fn()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
    });

    it('EMP-SES-05: active session for another exam (DP-900) is strictly NOT rendered on DP-700 screen', () => {
      const otherExamSession = createActiveSession({
        config: {
          mode: 'official',
          timeLimitMinutes: 60,
          certification: 'DP-900',
          count: 40,
        },
      });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={otherExamSession}
          onResumeExam={vi.fn()}
          onDiscardSession={vi.fn()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByTestId('resumption-card')).toBeNull();
      expect(screen.queryByTestId('resume-exam-btn')).toBeNull();
      expect(screen.queryByTestId('discard-session-btn')).toBeNull();
    });

    it('EMP-SES-06: active session time formatting (125 seconds -> "02:05")', () => {
      const session = createActiveSession({ timeSpent: 125 });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={session}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByText('02:05')).toBeInTheDocument();
    });

    it('EMP-SES-07: active session with zero answered questions displays 0%', () => {
      const emptyAnswersSession = createActiveSession({ userAnswers: {} });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={emptyAnswersSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByText(/0 de 2 questões respondidas \(0%\)/)).toBeInTheDocument();
    });

    it('EMP-SES-08: active session with 0 flagged items omits "Revisão:" indicator', () => {
      const noFlaggedSession = createActiveSession({ flaggedIndices: [] });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={noFlaggedSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByText(/Revisão:/)).toBeNull();
    });

    it('EMP-SES-09: component gracefully renders and handles clicks when onResumeExam and onDiscardSession are undefined', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={createActiveSession()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      const resumeBtn = screen.getByTestId('resume-exam-btn');
      const discardBtn = screen.getByTestId('discard-session-btn');

      // Clicking when handler is undefined should not throw
      expect(() => fireEvent.click(resumeBtn)).not.toThrow();
      expect(() => fireEvent.click(discardBtn)).not.toThrow();
    });
  });

  // =========================================================================
  // 4. Stress Tests & Edge Cases
  // =========================================================================
  describe('4. Adversarial Edge Cases & Boundary Conditions', () => {
    it('EMP-EDG-01: renders smoothly when questions prop is undefined/omitted', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByText('DP-700')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument(); // 0 available in bank
    });

    it('EMP-EDG-02: handles activeSession with empty questions array without division by zero NaN', () => {
      const emptyQuestionsSession = createActiveSession({
        questions: [],
        fullQuestions: [],
        userAnswers: {},
      });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={emptyQuestionsSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
      expect(screen.getByText(/0 de 0 questões respondidas \(0%\)/)).toBeInTheDocument();
      expect(screen.queryByText(/NaN%/)).toBeNull();
    });

    it('EMP-EDG-03: handles activeSession with negative timeSpent safely (clamps to 00:00)', () => {
      const negativeTimeSession = createActiveSession({ timeSpent: -50 });

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          activeSession={negativeTimeSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByText('00:00')).toBeInTheDocument();
    });

    it('EMP-EDG-04: all registered exams in EXAMS_REGISTRY can be rendered without crashing', () => {
      for (const exam of EXAMS_REGISTRY) {
        const { unmount } = render(
          <ExamDetailScreen
            exam={exam}
            questions={[]}
            onStartExam={vi.fn()}
            onReturnHub={vi.fn()}
          />
        );

        expect(screen.getByText(exam.title)).toBeInTheDocument();
        unmount();
      }
    });

    it('EMP-EDG-05: admin debug modal opens and forwards onStartDebugExam with certification', () => {
      const onStartDebugExam = vi.fn();
      const onStartExam = vi.fn();

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          isAdmin={true}
          onStartExam={onStartExam}
          onStartDebugExam={onStartDebugExam}
          onReturnHub={vi.fn()}
        />
      );

      const debugBtn = screen.getByTestId('start-debug-exam-btn');
      expect(debugBtn).toBeInTheDocument();

      fireEvent.click(debugBtn);

      // Modal is opened
      expect(screen.getByTestId('debug-tab-preset')).toBeInTheDocument();
      expect(screen.getByTestId('start-debug-exam-submit-btn')).toBeInTheDocument();

      // Submitting debug exam forwards to onStartDebugExam with certification DP-700
      fireEvent.click(screen.getByTestId('start-debug-exam-submit-btn'));
      expect(onStartDebugExam).toHaveBeenCalledTimes(1);
      const calledConfig = onStartDebugExam.mock.calls[0][1];
      expect(calledConfig.certification).toBe('DP-700');
      expect(calledConfig.isDebugMode).toBe(true);
    });
  });
});
