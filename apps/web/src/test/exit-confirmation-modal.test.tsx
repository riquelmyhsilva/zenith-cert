import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExitConfirmationModal } from '../components/exam/ExitConfirmationModal';
import { ExamScreen } from '../screens/ExamScreen';
import { ExamFooter } from '../components/exam/ExamFooter';
import type { ExamConfig, SingleChoiceQuestion } from '@zenith-cert/shared';

const mockQuestions: SingleChoiceQuestion[] = [
  {
    id: 'q-1',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'Questão 1: Conceito de dados relacionais',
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
    questionText: 'Questão 2: Conceito de dados NoSQL',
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
  timeLimitMinutes: 45,
  certification: 'DP-900',
};

describe('ExitConfirmationModal Component', () => {
  it('renders modal with title, description, summary and 3 explicit intent actions', () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const onClose = vi.fn();

    render(
      <ExitConfirmationModal
        isOpen={true}
        onClose={onClose}
        onSaveAndExit={onSave}
        onDiscardAndExit={onDiscard}
        answeredCount={1}
        totalQuestions={2}
      />
    );

    expect(screen.getByText('Encerrar sessão de exame')).toBeInTheDocument();
    expect(screen.getByText(/Deseja interromper sua sessão atual\?/i)).toBeInTheDocument();
    expect(screen.getByText('1 de 2')).toBeInTheDocument();

    // Check 3 explicit intent options
    expect(screen.getByText('Salvar progresso e sair')).toBeInTheDocument();
    expect(screen.getByText('Descartar alterações e sair')).toBeInTheDocument();
    expect(screen.getByText('Cancelar e permanecer no exame')).toBeInTheDocument();
  });

  it('triggers onSaveAndExit when clicking "Salvar progresso e sair"', () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const onClose = vi.fn();

    render(
      <ExitConfirmationModal
        isOpen={true}
        onClose={onClose}
        onSaveAndExit={onSave}
        onDiscardAndExit={onDiscard}
      />
    );

    fireEvent.click(screen.getByText('Salvar progresso e sair'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('triggers onDiscardAndExit when clicking "Descartar alterações e sair"', () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const onClose = vi.fn();

    render(
      <ExitConfirmationModal
        isOpen={true}
        onClose={onClose}
        onSaveAndExit={onSave}
        onDiscardAndExit={onDiscard}
      />
    );

    fireEvent.click(screen.getByText('Descartar alterações e sair'));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('triggers onClose when clicking "Cancelar e permanecer no exame"', () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const onClose = vi.fn();

    render(
      <ExitConfirmationModal
        isOpen={true}
        onClose={onClose}
        onSaveAndExit={onSave}
        onDiscardAndExit={onDiscard}
      />
    );

    fireEvent.click(screen.getByText('Cancelar e permanecer no exame'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();
  });
});

describe('Exam Footer Unification', () => {
  it('does not display redundant "Salvar e sair" link in ExamFooter', () => {
    render(
      <ExamFooter
        isFlagged={false}
        isFirstQuestion={true}
        isLastQuestion={false}
        isStudyMode={false}
        onToggleFlag={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onFinish={vi.fn()}
      />
    );

    expect(screen.queryByText('Salvar e sair')).toBeNull();
    expect(screen.getByText('Marcar para revisão')).toBeInTheDocument();
    expect(screen.getByText('Próxima')).toBeInTheDocument();
  });
});

describe('ExamScreen Exit Disambiguation Flow', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('opens ExitConfirmationModal when clicking header exit button and does not render footer "Salvar e sair"', () => {
    const onExit = vi.fn();

    render(
      <ExamScreen
        questions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={vi.fn()}
      />
    );

    // Verify footer doesn't contain "Salvar e sair"
    expect(screen.queryByText('Salvar e sair')).toBeNull();

    // Modal is initially closed
    expect(screen.queryByText('Encerrar sessão de exame')).toBeNull();

    // Click exit button in header
    const exitBtn = screen.getByTestId('exam-exit-button');
    fireEvent.click(exitBtn);

    // Modal is now visible
    expect(screen.getByText('Encerrar sessão de exame')).toBeInTheDocument();
    expect(screen.getByText('Salvar progresso e sair')).toBeInTheDocument();
    expect(screen.getByText('Descartar alterações e sair')).toBeInTheDocument();
    expect(screen.getByText('Cancelar e permanecer no exame')).toBeInTheDocument();
  });

  it('handles "Salvar progresso e sair" by keeping sessionStorage and calling onExit', () => {
    const onExit = vi.fn();

    render(
      <ExamScreen
        questions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={vi.fn()}
      />
    );

    // Answer first question so state is saved
    fireEvent.click(screen.getByText('Opção 1A'));
    expect(sessionStorage.getItem('zenith_active_exam_session')).not.toBeNull();

    // Click exit button
    fireEvent.click(screen.getByTestId('exam-exit-button'));

    // Click Save & Exit
    fireEvent.click(screen.getByText('Salvar progresso e sair'));

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('zenith_active_exam_session')).not.toBeNull();
  });

  it('handles "Descartar alterações e sair" by clearing sessionStorage and calling onExit', () => {
    const onExit = vi.fn();

    render(
      <ExamScreen
        questions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={vi.fn()}
      />
    );

    // Answer first question so state is saved
    fireEvent.click(screen.getByText('Opção 1A'));
    expect(sessionStorage.getItem('zenith_active_exam_session')).not.toBeNull();

    // Click exit button
    fireEvent.click(screen.getByTestId('exam-exit-button'));

    // Click Discard & Exit
    fireEvent.click(screen.getByText('Descartar alterações e sair'));

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('zenith_active_exam_session')).toBeNull();
  });

  it('handles "Cancelar e permanecer no exame" by keeping user on exam screen without exiting', () => {
    const onExit = vi.fn();

    render(
      <ExamScreen
        questions={mockQuestions}
        config={mockConfig}
        onExit={onExit}
        onComplete={vi.fn()}
      />
    );

    // Click exit button
    fireEvent.click(screen.getByTestId('exam-exit-button'));
    expect(screen.getByText('Encerrar sessão de exame')).toBeInTheDocument();

    // Click Cancel & Stay
    fireEvent.click(screen.getByText('Cancelar e permanecer no exame'));

    expect(onExit).not.toHaveBeenCalled();
    // Modal is closed
    expect(screen.queryByText('Encerrar sessão de exame')).toBeNull();
  });
});
