import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ResultsScreen } from '../screens/ResultsScreen';
import * as reviewService from '../lib/reviewService';
import type {
  ExamAttempt,
  Question,
  UserAnswersMap,
  SingleChoiceQuestion,
  MultipleChoiceQuestion,
  DropdownQuestion,
  YesNoGridQuestion,
  DragDropQuestion,
} from '@zenith-cert/shared';

// Mock useAuth
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'test-user-123', email: 'test@zenith.com' },
    isAdmin: false,
    loading: false,
  }),
}));

const mockSingleChoice: SingleChoiceQuestion = {
  id: 'q1',
  certification: 'DP-900',
  topic: 'Conceitos de Nuvem',
  questionType: 'single_choice',
  questionText: 'Qual é o principal benefício do Azure Cosmos DB?',
  options: [
    { id: 'opt_a', text: 'Banco relacional clássico' },
    { id: 'opt_b', text: 'Banco NoSQL distribuído globalmente' },
  ],
  correctAnswers: ['opt_b'],
  explanation: 'Azure Cosmos DB é um serviço de banco de dados multimodelo distribuído globalmente.',
};

const mockMultipleChoice: MultipleChoiceQuestion = {
  id: 'q2',
  certification: 'DP-900',
  topic: 'Armazenamento',
  questionType: 'multiple_choice',
  questionText: 'Quais dos seguintes são tipos de redundância no Azure Storage? (Escolha duas)',
  options: [
    { id: 'lrs', text: 'LRS (Locally Redundant Storage)' },
    { id: 'zrs', text: 'ZRS (Zone-Redundant Storage)' },
    { id: 'invalid', text: 'WRS (Worldwide Redundant Storage)' },
  ],
  correctAnswers: ['lrs', 'zrs'],
  explanation: 'LRS e ZRS são opções válidas de replicação.',
};

const mockDropdown: DropdownQuestion = {
  id: 'q3',
  certification: 'DP-900',
  topic: 'Análise de Dados',
  questionType: 'dropdown',
  questionText: 'Complete as lacunas com os serviços adequados do Azure.',
  slots: [
    { id: 'slot1', options: ['Azure Synapse', 'Azure Blob'] },
    { id: 'slot2', options: ['Power BI', 'Cosmos DB'] },
  ],
  correctAnswers: { slot1: 'Azure Synapse', slot2: 'Power BI' },
  explanation: 'Azure Synapse é para data warehousing e Power BI para visualização.',
};

const mockYesNoGrid: YesNoGridQuestion = {
  id: 'q4',
  certification: 'DP-900',
  topic: 'Segurança e Governança',
  questionType: 'yes_no_grid',
  questionText: 'Avalie se cada afirmação é Verdadeira (Sim) ou Falsa (Não).',
  statements: [
    { id: 's1', text: 'O Azure Synapse suporta Apache Spark.' },
    { id: 's2', text: 'O Azure SQL Database não suporta backups automáticos.' },
  ],
  correctAnswers: { s1: 'Yes', s2: 'No' },
  explanation: 'Synapse suporta Spark e Azure SQL possui backups automáticos.',
};

const mockDragDrop: DragDropQuestion = {
  id: 'q5',
  certification: 'DP-900',
  topic: 'Conceitos Gerais',
  questionType: 'drag_and_drop',
  questionText: 'Associe cada conceito ao seu objetivo correspondente.',
  items: [
    { id: 'i1', text: 'ETL' },
    { id: 'i2', text: 'Data Lake' },
  ],
  targets: [
    { id: 't1', label: 'Transformação de dados' },
    { id: 't2', label: 'Repositório bruto centralizado' },
  ],
  correctMapping: { t1: 'i1', t2: 'i2' },
  explanation: 'ETL é extração/transformação/carga e Data Lake armazena dados em formato bruto.',
};

const allMockQuestions: Question[] = [
  mockSingleChoice,
  mockMultipleChoice,
  mockDropdown,
  mockYesNoGrid,
  mockDragDrop,
];

const mockAttempt: ExamAttempt = {
  certification: 'DP-900',
  mode: 'official',
  totalQuestions: 5,
  correctCount: 3,
  scorePercentage: 60,
  scaledScore: 600,
  passed: false,
  timeSpentSeconds: 125,
  topicBreakdown: {
    'conceitos de nuvem': { name: 'Conceitos de Nuvem', total: 1, correct: 1 },
    'armazenamento': { name: 'Armazenamento', total: 1, correct: 1 },
    'análise de dados': { name: 'Análise de Dados', total: 1, correct: 0 },
    'segurança e governança': { name: 'Segurança e Governança', total: 1, correct: 1 },
    'conceitos gerais': { name: 'Conceitos Gerais', total: 1, correct: 0 },
  },
};

const mockUserAnswers: UserAnswersMap = {
  0: 'opt_b', // Q1 correct (opt_b)
  1: ['lrs', 'invalid'], // Q2 incorrect (expected ['lrs', 'zrs'])
  2: { slot1: 'Azure Synapse', slot2: 'Cosmos DB' }, // Q3 incorrect (slot2 expected 'Power BI')
  3: { s1: 'Yes', s2: 'No' }, // Q4 correct (s1=Yes, s2=No)
  4: { t1: 'i2', t2: 'i1' }, // Q5 incorrect (reversed)
};

describe('ResultsScreen — Detalhamento por Questão (Accordion, Comparativo 5 Tipos e Marcação)', () => {
  const onRetryAll = vi.fn();
  const onRetryFailed = vi.fn();
  const onReturnHub = vi.fn();
  const onOpenReview = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(reviewService, 'saveReviewItem').mockResolvedValue();
    vi.spyOn(reviewService, 'removeReviewItem').mockResolvedValue();
  });

  it('renders default collapsed state (Nível 1) for all questions', () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set([0])}
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // Verify 5 questions are rendered in collapsed accordion items
    expect(screen.getByTestId('question-result-item-0')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-2')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-3')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-4')).toBeInTheDocument();

    // Verify binary correct/incorrect status badges
    expect(screen.getByTestId('status-badge-q-0')).toHaveTextContent('Correto');
    expect(screen.getByTestId('status-badge-q-1')).toHaveTextContent('Incorreto');
    expect(screen.getByTestId('status-badge-q-2')).toHaveTextContent('Incorreto');
    expect(screen.getByTestId('status-badge-q-3')).toHaveTextContent('Correto');
    expect(screen.getByTestId('status-badge-q-4')).toHaveTextContent('Incorreto');

    // Expanded contents should NOT be visible initially
    expect(screen.queryByTestId('question-expanded-content-0')).not.toBeInTheDocument();
    expect(screen.queryByTestId('question-expanded-content-1')).not.toBeInTheDocument();
  });

  it('expands an individual question on click to show comparison and explanation (Nível 2)', async () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set()}
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // Click on Question 1 item header
    const item0 = screen.getByTestId('question-result-item-0');
    fireEvent.click(item0.querySelector('[role="button"]')!);

    // Expanded container should now be visible
    expect(screen.getByTestId('question-expanded-content-0')).toBeInTheDocument();

    // Verify SingleChoice comparison elements
    expect(screen.getByText('Sua resposta (Correta)')).toBeInTheDocument();
    expect(screen.getByText('Banco NoSQL distribuído globalmente')).toBeInTheDocument();
    expect(screen.getByText(/Azure Cosmos DB é um serviço de banco de dados multimodelo/i)).toBeInTheDocument();
  });

  it('correctly renders comparison for MultipleChoice (Q2), Dropdown (Q3), YesNoGrid (Q4), and DragAndDrop (Q5)', () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set()}
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // Click Expand All button
    fireEvent.click(screen.getByTestId('expand-all-btn'));

    // 1. Multiple Choice (Q2)
    expect(screen.getByTestId('question-expanded-content-1')).toBeInTheDocument();
    expect(screen.getByText('Gabarito (Não selecionada)')).toBeInTheDocument();
    expect(screen.getByText('ZRS (Zone-Redundant Storage)')).toBeInTheDocument();

    // 2. Dropdown (Q3)
    expect(screen.getByTestId('question-expanded-content-2')).toBeInTheDocument();
    expect(screen.getByText('Lacuna #1')).toBeInTheDocument();
    expect(screen.getByText('Lacuna #2')).toBeInTheDocument();
    expect(screen.getByText('Power BI')).toBeInTheDocument();

    // 3. Yes/No Grid (Q4)
    expect(screen.getByTestId('question-expanded-content-3')).toBeInTheDocument();
    expect(screen.getByText('O Azure Synapse suporta Apache Spark.')).toBeInTheDocument();
    expect(screen.getByText('O Azure SQL Database não suporta backups automáticos.')).toBeInTheDocument();

    // 4. Drag and Drop (Q5)
    expect(screen.getByTestId('question-expanded-content-4')).toBeInTheDocument();
    expect(screen.getByText(/Transformação de dados/i)).toBeInTheDocument();
    expect(screen.getByText(/Repositório bruto centralizado/i)).toBeInTheDocument();
    expect(screen.getByText('Opções Disponíveis no Repositório:')).toBeInTheDocument();
  });

  it('supports Expandir Todas and Recolher Todas global controls', () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set()}
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // Click "Expandir Todas"
    fireEvent.click(screen.getByTestId('expand-all-btn'));
    expect(screen.getByTestId('question-expanded-content-0')).toBeInTheDocument();
    expect(screen.getByTestId('question-expanded-content-1')).toBeInTheDocument();
    expect(screen.getByTestId('question-expanded-content-2')).toBeInTheDocument();
    expect(screen.getByTestId('question-expanded-content-3')).toBeInTheDocument();
    expect(screen.getByTestId('question-expanded-content-4')).toBeInTheDocument();

    // Click "Recolher Todas"
    fireEvent.click(screen.getByTestId('collapse-all-btn'));
    expect(screen.queryByTestId('question-expanded-content-0')).not.toBeInTheDocument();
    expect(screen.queryByTestId('question-expanded-content-1')).not.toBeInTheDocument();
  });

  it('allows flagging and unflagging questions for review post-exam, persisting to reviewService', async () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set()}
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // Flag Question 2 via quick toggle button
    const quickFlagBtn1 = screen.getByTestId('quick-toggle-flag-btn-1');
    fireEvent.click(quickFlagBtn1);

    // Verify optimistic update and call to reviewService.saveReviewItem
    expect(screen.getByTestId('flagged-badge-1')).toBeInTheDocument();
    expect(reviewService.saveReviewItem).toHaveBeenCalledTimes(1);
    expect(reviewService.saveReviewItem).toHaveBeenCalledWith(
      'test-user-123',
      expect.objectContaining({
        questionId: expect.any(String),
        topic: 'Armazenamento',
        flagged_for_review: true,
      })
    );

    // Unflag Question 2 by clicking again
    fireEvent.click(quickFlagBtn1);
    expect(screen.queryByTestId('flagged-badge-1')).not.toBeInTheDocument();
    expect(reviewService.removeReviewItem).toHaveBeenCalledTimes(1);
  });

  it('filters questions by status: Todas, Apenas Erradas, Marcadas p/ Revisão', () => {
    render(
      <ResultsScreen
        attempt={mockAttempt}
        questions={allMockQuestions}
        userAnswers={mockUserAnswers}
        flaggedQuestions={new Set([0])} // Question 0 is flagged and correct
        onRetryAll={onRetryAll}
        onRetryFailed={onRetryFailed}
        onReturnHub={onReturnHub}
        onOpenReview={onOpenReview}
      />
    );

    // 1. Filter: "Apenas Erradas" (Q1, Q2, Q4 are wrong => idx 1, 2, 4)
    fireEvent.click(screen.getByTestId('filter-incorrect-btn'));
    expect(screen.queryByTestId('question-result-item-0')).not.toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-2')).toBeInTheDocument();
    expect(screen.queryByTestId('question-result-item-3')).not.toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-4')).toBeInTheDocument();

    // 2. Filter: "Marcadas p/ Revisão" (Only Q0 is flagged)
    fireEvent.click(screen.getByTestId('filter-flagged-btn'));
    expect(screen.getByTestId('question-result-item-0')).toBeInTheDocument();
    expect(screen.queryByTestId('question-result-item-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('question-result-item-2')).not.toBeInTheDocument();
    expect(screen.queryByTestId('question-result-item-3')).not.toBeInTheDocument();
    expect(screen.queryByTestId('question-result-item-4')).not.toBeInTheDocument();

    // 3. Filter: "Todas as Questões"
    fireEvent.click(screen.getByTestId('filter-all-btn'));
    expect(screen.getByTestId('question-result-item-0')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-2')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-3')).toBeInTheDocument();
    expect(screen.getByTestId('question-result-item-4')).toBeInTheDocument();
  });
});
