import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamHeader } from '../components/exam/ExamHeader';
import { ExamScreen } from '../screens/ExamScreen';
import type { ExamConfig, SingleChoiceQuestion } from '@zenith-cert/shared';

describe('Sticky Header & Progress Bar Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders ExamHeader with sticky positioning classes', () => {
    const { container } = render(
      <ExamHeader
        certification="DP-900"
        mode="official"
        timeRemainingSeconds={1800}
        currentQuestionIndex={0}
        totalQuestions={10}
        progressPercent={25}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );

    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('sticky');
    expect(header).toHaveClass('top-0');
    expect(header).toHaveClass('z-30');
  });

  it('renders mode indicator centered in the header container', () => {
    render(
      <ExamHeader
        certification="DP-900"
        mode="study"
        timeRemainingSeconds={1800}
        currentQuestionIndex={0}
        totalQuestions={10}
        progressPercent={25}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );

    const modeBadge = screen.getByText('MODO PRÁTICA');
    expect(modeBadge).toBeInTheDocument();
    const modeContainer = modeBadge.parentElement;
    expect(modeContainer).toHaveClass('absolute');
    expect(modeContainer).toHaveClass('left-1/2');
    expect(modeContainer).toHaveClass('-translate-x-1/2');
  });

  it('renders dynamic exam title corresponding to the certification (DP-600, DP-700, DP-900)', () => {
    const { unmount } = render(
      <ExamHeader
        certification="DP-600"
        mode="official"
        currentQuestionIndex={0}
        totalQuestions={45}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('exam-header-title')).toHaveTextContent('FABRIC ANALYTICS ENGINEER ASSOCIATE');
    unmount();

    const { unmount: unmount700 } = render(
      <ExamHeader
        certification="DP-700"
        mode="official"
        currentQuestionIndex={0}
        totalQuestions={45}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('exam-header-title')).toHaveTextContent('FABRIC DATA ENGINEER ASSOCIATE');
    unmount700();

    const { unmount: unmount900 } = render(
      <ExamHeader
        certification="DP-900"
        mode="official"
        currentQuestionIndex={0}
        totalQuestions={40}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );
    expect(screen.getByTestId('exam-header-title')).toHaveTextContent('AZURE DATA FUNDAMENTALS');
    unmount900();
  });

  it('renders progress bar inside the sticky header element with correct width and accessible attributes', () => {
    const { container } = render(
      <ExamHeader
        certification="DP-900"
        mode="official"
        timeRemainingSeconds={1800}
        currentQuestionIndex={2}
        totalQuestions={10}
        progressPercent={30}
        onOpenDrawer={vi.fn()}
        onExit={vi.fn()}
      />
    );

    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(header).toContainElement(progressBar);
    expect(progressBar).toHaveAttribute('aria-valuenow', '30');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');

    const innerBar = progressBar.querySelector('div');
    expect(innerBar).toHaveStyle({ width: '30%' });
  });

  it('does not advance progress when selecting answers, only when navigating to the next question', () => {
    const mockQuestions: SingleChoiceQuestion[] = [
      {
        id: 'q-1',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Questão 1',
        explanation: 'Exp 1',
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
        questionText: 'Questão 2',
        explanation: 'Exp 2',
        options: [
          { id: 'opt-2a', text: 'Opção 2A' },
          { id: 'opt-2b', text: 'Opção 2B' },
        ],
        correctAnswers: ['opt-2a'],
      },
    ];

    const config: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 45,
      certification: 'DP-900',
    };

    const { container } = render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(header).toContainElement(progressBar);
    expect(progressBar).toHaveAttribute('aria-valuenow', '0');

    // Selecting an answer on Question 1 must NOT advance progress bar
    const option1A = screen.getByText('Opção 1A');
    fireEvent.click(option1A);

    expect(progressBar).toHaveAttribute('aria-valuenow', '0');
    let innerBar = progressBar.querySelector('div');
    expect(innerBar).toHaveStyle({ width: '0%' });

    // Navigating to the next question ("Próxima") MUST advance progress bar to 50%
    const nextBtn = screen.getByText('Próxima');
    fireEvent.click(nextBtn);

    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
    innerBar = progressBar.querySelector('div');
    expect(innerBar).toHaveStyle({ width: '50%' });

    // Going back to Question 1 retains the progress bar at 50%
    const prevBtn = screen.getByText('Anterior');
    fireEvent.click(prevBtn);

    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
  });

  it('advances progress even when a question is skipped blank and navigated next', () => {
    const mockQuestions: SingleChoiceQuestion[] = [
      {
        id: 'q-1',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Questão 1',
        explanation: 'Exp 1',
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
        questionText: 'Questão 2',
        explanation: 'Exp 2',
        options: [
          { id: 'opt-2a', text: 'Opção 2A' },
          { id: 'opt-2b', text: 'Opção 2B' },
        ],
        correctAnswers: ['opt-2a'],
      },
    ];

    const config: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 45,
      certification: 'DP-900',
    };

    render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '0');

    // Skip question 1 without selecting any option and click next
    const nextBtn = screen.getByText('Próxima');
    fireEvent.click(nextBtn);

    // Progress bar advances because question 1 was navigated through
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
  });

  it('restores progress bar percent from saved session navigatedIndices upon resumption', () => {
    const mockQuestions: SingleChoiceQuestion[] = [
      {
        id: 'q-1',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Questão 1',
        explanation: 'Exp 1',
        options: [{ id: 'opt-1a', text: 'Opção 1A' }],
        correctAnswers: ['opt-1a'],
      },
      {
        id: 'q-2',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'non-relational data',
        questionText: 'Questão 2',
        explanation: 'Exp 2',
        options: [{ id: 'opt-2a', text: 'Opção 2A' }],
        correctAnswers: ['opt-2a'],
      },
      {
        id: 'q-3',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'analytics',
        questionText: 'Questão 3',
        explanation: 'Exp 3',
        options: [{ id: 'opt-3a', text: 'Opção 3A' }],
        correctAnswers: ['opt-3a'],
      },
      {
        id: 'q-4',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'analytics',
        questionText: 'Questão 4',
        explanation: 'Exp 4',
        options: [{ id: 'opt-4a', text: 'Opção 4A' }],
        correctAnswers: ['opt-4a'],
      },
    ];

    const config: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 45,
      certification: 'DP-900',
    };

    // Prepopulate storage with an active session where 2 questions were navigated
    localStorage.setItem(
      'zenith_active_exam_session',
      JSON.stringify({
        questions: mockQuestions,
        config,
        currentIndex: 2,
        userAnswers: { 0: 'opt-1a' },
        flaggedIndices: [],
        checkedIndices: [],
        navigatedIndices: [0, 1],
        timeSpent: 40,
        timeRemaining: 2660,
        savedAt: Date.now(),
      })
    );

    render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    // Progress bar should be 2 out of 4 = 50%
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
    const innerBar = progressBar.querySelector('div');
    expect(innerBar).toHaveStyle({ width: '50%' });
  });
});
