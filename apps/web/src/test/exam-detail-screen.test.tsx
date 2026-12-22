import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import { getExamDefinition, type Question } from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';

describe('Tier 2: ExamDetailScreen Component', () => {
  const dp700 = getExamDefinition('DP-700')!;
  const az900 = getExamDefinition('AZ-900')!;

  const mockQuestions: Question[] = [
    {
      id: 'dp700-1',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Fabric Question 1',
      explanation: 'Explanation 1',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'dp700-2',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Monitor and optimize data analytics solutions',
      questionText: 'Fabric Question 2',
      explanation: 'Explanation 2',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
  ];

  const mockActiveSession: ActiveExamSession = {
    currentIndex: 1,
    userAnswers: { 0: ['a'] },
    flaggedIndices: [0],
    checkedIndices: [0],
    timeSpent: 120,
    timeRemaining: 5280,
    savedAt: Date.now(),
    questions: [mockQuestions[0], mockQuestions[1]],
    fullQuestions: [mockQuestions[0], mockQuestions[1]],
    config: {
      mode: 'official',
      timeLimitMinutes: 90,
      certification: 'DP-700',
      count: 45,
    },
  };

  it('TC-T2D-01: renders structured header with title, provider, badge, description, and metadata ribbon', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    expect(screen.getByText('Microsoft Fabric')).toBeInTheDocument();
    expect(screen.getByText('DP-700')).toBeInTheDocument();
    expect(screen.getByText(/Planejamento, ingestão, transformação/)).toBeInTheDocument();

    // Metadata ribbon
    expect(screen.getByText('Questões oficiais')).toBeInTheDocument();
    expect(screen.getByText('45')).toBeInTheDocument();
    expect(screen.getAllByText('90 min').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('700/1000')).toBeInTheDocument();
    expect(screen.getByText('Banco disponível')).toBeInTheDocument();
  });

  it('TC-T2D-02: renders official domains breakdown with labels and bank percentages', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByText('Ingest and transform data')).toBeInTheDocument();
    expect(screen.getByText('Monitor and optimize data analytics solutions')).toBeInTheDocument();
    expect(screen.getByText('Design and implement data security and governance')).toBeInTheDocument();
    expect(screen.getAllByText('50% do banco').length).toBe(2);
  });

  it('TC-T2D-03: return button invokes onReturnHub when clicked', () => {
    const onReturnHub = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={vi.fn()}
        onReturnHub={onReturnHub}
      />
    );

    const returnBtn = screen.getByTestId('return-to-hub-btn');
    fireEvent.click(returnBtn);

    expect(onReturnHub).toHaveBeenCalledTimes(1);
  });

  it('TC-T2D-04: official mode button triggers onStartExam with official timed configuration', () => {
    const onStartExam = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const officialBtn = screen.getByTestId('start-official-mode-btn');
    fireEvent.click(officialBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'official',
      timeLimitMinutes: 90,
      count: 45,
      certification: 'DP-700',
    });
  });

  it('TC-T2D-05: study mode button triggers onStartExam with study untimed configuration', () => {
    const onStartExam = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const studyBtn = screen.getByTestId('start-study-mode-btn');
    fireEvent.click(studyBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'study',
      timeLimitMinutes: 0,
      count: 45,
      certification: 'DP-700',
    });
  });

  it('TC-T2D-06: custom mode allows configuring topic and count, then launches custom configuration', () => {
    const onStartExam = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('start-custom-mode-btn'));
    const topicSelect = screen.getByLabelText('Filtrar por domínio');
    const countSelect = screen.getByLabelText('Quantidade de questões');
    const modeSelect = screen.getByLabelText('Modo de resolução');

    fireEvent.change(topicSelect, { target: { value: 'ingest-and-transform' } });
    fireEvent.change(countSelect, { target: { value: '15' } });
    fireEvent.change(modeSelect, { target: { value: 'study' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar simulado' }));

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'study',
      timeLimitMinutes: 0,
      certification: 'DP-700',
      topic: 'ingest-and-transform',
      count: 15,
    });
  });

  it('TC-T2D-07: custom mode with "all" domains passes topic: null', () => {
    const onStartExam = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('start-custom-mode-btn'));
    const topicSelect = screen.getByLabelText('Filtrar por domínio');
    const countSelect = screen.getByLabelText('Quantidade de questões');
    const modeSelect = screen.getByLabelText('Modo de resolução');

    fireEvent.change(topicSelect, { target: { value: 'all' } });
    fireEvent.change(countSelect, { target: { value: '30' } });
    fireEvent.change(modeSelect, { target: { value: 'study' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar simulado' }));

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'study',
      timeLimitMinutes: 0,
      certification: 'DP-700',
      topic: null,
      count: 30,
    });
  });

  it('TC-T2D-08: active session banner renders when active session exists for this exam', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockActiveSession}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
    expect(screen.getByText('Pausada')).toBeInTheDocument();
    expect(screen.getByText(/1 de 2 respondida/)).toBeInTheDocument();
    expect(screen.getByTestId('resume-exam-btn')).toBeInTheDocument();
    expect(screen.getByTestId('discard-session-btn')).toBeInTheDocument();
  });

  it('TC-T2D-09: clicking resume button calls onResumeExam', () => {
    const onResumeExam = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockActiveSession}
        onResumeExam={onResumeExam}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    const resumeBtn = screen.getByTestId('resume-exam-btn');
    fireEvent.click(resumeBtn);

    expect(onResumeExam).toHaveBeenCalledTimes(1);
  });

  it('TC-T2D-10: clicking discard button calls onDiscardSession', () => {
    const onDiscardSession = vi.fn();
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockActiveSession}
        onResumeExam={vi.fn()}
        onDiscardSession={onDiscardSession}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    const discardBtn = screen.getByTestId('discard-session-btn');
    fireEvent.click(discardBtn);

    expect(onDiscardSession).toHaveBeenCalledTimes(1);
  });

  it('TC-T2D-11: active session banner is NOT rendered when activeSession is for a different exam', () => {
    const differentSession: ActiveExamSession = {
      ...mockActiveSession,
      config: {
        ...mockActiveSession.config,
        certification: 'DP-900',
      },
    };

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={differentSession}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.queryByTestId('resumption-card')).toBeNull();
  });

  it('TC-T2D-12: coming soon exam (AZ-900) renders coming soon notice and hides mode execution buttons', () => {
    render(
      <ExamDetailScreen
        exam={az900}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByText('Azure Fundamentals')).toBeInTheDocument();
    expect(screen.getByText('Certificação em preparação')).toBeInTheDocument();
    expect(screen.queryByTestId('start-official-mode-btn')).toBeNull();
    expect(screen.queryByTestId('start-study-mode-btn')).toBeNull();
    expect(screen.queryByTestId('start-custom-mode-btn')).toBeNull();
  });

  it('TC-T2D-13: admin debug exam button is rendered only when isAdmin is true', () => {
    const { rerender } = render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        isAdmin={false}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull();

    rerender(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        isAdmin={true}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByTestId('start-debug-exam-btn')).toBeInTheDocument();
  });
});
