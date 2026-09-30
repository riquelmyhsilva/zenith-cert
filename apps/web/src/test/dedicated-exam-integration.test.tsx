import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import { getExamDefinition, type Question } from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';

describe('Tier 3: Dedicated Exam & Session Integration', () => {
  const dp700 = getExamDefinition('DP-700')!;
  const dp900 = getExamDefinition('DP-900')!;

  const mockQuestions: Question[] = [
    {
      id: 'dp700-1',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Test Question 1',
      explanation: 'Explanation 1',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'dp700-2',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Monitor and optimize data analytics solutions',
      questionText: 'Test Question 2',
      explanation: 'Explanation 2',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'dp700-3',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Test Question 3',
      explanation: 'Explanation 3',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
  ];

  const mockDp700Session: ActiveExamSession = {
    currentIndex: 1,
    userAnswers: { 0: ['a'] },
    flaggedIndices: [0],
    checkedIndices: [0],
    timeSpent: 150, // 02:30
    timeRemaining: 5250,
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

  it('TC-T3-01: active session alert renders with progress metrics (time spent, questions answered)', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockDp700Session}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
    expect(screen.getByText('SESSÃO PAUSADA')).toBeInTheDocument();
    expect(screen.getByText(/1 de 2 questões respondidas \(50%\)/)).toBeInTheDocument();
    expect(screen.getByText('02:30')).toBeInTheDocument();
  });

  it('TC-T3-02: active session alert displays flagged question count', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockDp700Session}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.getByText('Revisão:')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('TC-T3-03: no resumption alert rendered when activeSession is null', () => {
    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={null}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.queryByTestId('resumption-card')).toBeNull();
    expect(screen.queryByText('SESSÃO PAUSADA')).toBeNull();
  });

  it('TC-T3-04: active session isolation by certification (DP-900 session hidden on DP-700 screen)', () => {
    const dp900Session: ActiveExamSession = {
      ...mockDp700Session,
      config: {
        ...mockDp700Session.config,
        certification: 'DP-900',
      },
    };

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={dp900Session}
        onResumeExam={vi.fn()}
        onDiscardSession={vi.fn()}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    expect(screen.queryByTestId('resumption-card')).toBeNull();
  });

  it('TC-T3-05: resume button triggers onResumeExam callback without invoking onStartExam', () => {
    const onResumeExam = vi.fn();
    const onStartExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockDp700Session}
        onResumeExam={onResumeExam}
        onDiscardSession={vi.fn()}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const resumeBtn = screen.getByTestId('resume-exam-btn');
    fireEvent.click(resumeBtn);

    expect(onResumeExam).toHaveBeenCalledTimes(1);
    expect(onStartExam).not.toHaveBeenCalled();
  });

  it('TC-T3-06: discard session button triggers onDiscardSession callback', () => {
    const onDiscardSession = vi.fn();
    const onResumeExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        activeSession={mockDp700Session}
        onResumeExam={onResumeExam}
        onDiscardSession={onDiscardSession}
        onStartExam={vi.fn()}
        onReturnHub={vi.fn()}
      />
    );

    const discardBtn = screen.getByTestId('discard-session-btn');
    fireEvent.click(discardBtn);

    expect(onDiscardSession).toHaveBeenCalledTimes(1);
    expect(onResumeExam).not.toHaveBeenCalled();
  });

  it('TC-T3-07: launching official simulation for DP-700 passes 45 questions and 90 minutes limit', () => {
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
      certification: 'DP-700',
      count: 45,
    });
  });

  it('TC-T3-08: launching official simulation for DP-900 passes 40 questions and 60 minutes limit', () => {
    const onStartExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp900}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const officialBtn = screen.getByTestId('start-official-mode-btn');
    fireEvent.click(officialBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'official',
      timeLimitMinutes: 60,
      certification: 'DP-900',
      count: 40,
    });
  });

  it('TC-T3-09: launching study mode passes untimed configuration (0 min)', () => {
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
      certification: 'DP-700',
      count: 45,
    });
  });

  it('TC-T3-10: custom mode configuration with domain filter and count filter launches correctly', () => {
    const onStartExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const topicSelect = screen.getByTestId('custom-topic-select');
    const countSelect = screen.getByTestId('custom-count-select');
    const customBtn = screen.getByTestId('start-custom-mode-btn');

    fireEvent.change(topicSelect, { target: { value: 'ingest-and-transform' } });
    fireEvent.change(countSelect, { target: { value: '15' } });
    fireEvent.click(customBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'study',
      timeLimitMinutes: 0,
      certification: 'DP-700',
      topic: 'ingest-and-transform',
      count: 15,
    });
  });

  it('TC-T3-11: custom mode with timed simulation option launches official mode with specified count', () => {
    const onStartExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const countSelect = screen.getByTestId('custom-count-select');
    const modeSelect = screen.getByTestId('custom-mode-select');
    const customBtn = screen.getByTestId('start-custom-mode-btn');

    fireEvent.change(countSelect, { target: { value: '30' } });
    fireEvent.change(modeSelect, { target: { value: 'official' } });
    fireEvent.click(customBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'official',
      timeLimitMinutes: 90,
      certification: 'DP-700',
      topic: null,
      count: 30,
    });
  });

  it('TC-T3-12: custom mode selecting "all" questions calculates domain count dynamically', () => {
    const onStartExam = vi.fn();

    render(
      <ExamDetailScreen
        exam={dp700}
        questions={mockQuestions}
        onStartExam={onStartExam}
        onReturnHub={vi.fn()}
      />
    );

    const topicSelect = screen.getByTestId('custom-topic-select');
    const countSelect = screen.getByTestId('custom-count-select');
    const customBtn = screen.getByTestId('start-custom-mode-btn');

    // 2 questions in mockQuestions match 'ingest-and-transform'
    fireEvent.change(topicSelect, { target: { value: 'ingest-and-transform' } });
    fireEvent.change(countSelect, { target: { value: 'all' } });
    fireEvent.click(customBtn);

    expect(onStartExam).toHaveBeenCalledWith({
      mode: 'study',
      timeLimitMinutes: 0,
      certification: 'DP-700',
      topic: 'ingest-and-transform',
      count: 2,
    });
  });

  it('TC-T3-13: return to hub button triggers onReturnHub callback exactly once', () => {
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
});
