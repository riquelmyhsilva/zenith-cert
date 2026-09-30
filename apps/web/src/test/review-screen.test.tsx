import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { ReviewScreen } from '../screens/ReviewScreen';
import { saveLocalReviewItems, getReviewStorageKey } from '../lib/reviewService';
import type { ReviewItem } from '@zenith-cert/shared';

// Mock useAuth
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'user_review_test', displayName: 'Engenheiro Azure' },
    loading: false,
    isAdmin: true,
  }),
}));

const mockReviewItems: ReviewItem[] = [
  {
    id: 'q1',
    userId: 'user_review_test',
    questionId: 'q1',
    certification: 'DP-900',
    topic: 'Relational Data on Azure',
    questionText: 'Qual serviço Azure SQL oferece compatibilidade nativa com SQL Server local?',
    questionType: 'single_choice',
    flagged_for_review: true,
    status: 'pending',
    flaggedAt: '2026-08-17T12:00:00Z',
    sourceQuestionNumber: 15,
    questionSnapshot: {
      id: 'q1',
      certification: 'DP-900',
      topic: 'Relational Data on Azure',
      questionType: 'single_choice',
      questionText: 'Qual serviço Azure SQL oferece compatibilidade nativa com SQL Server local?',
      options: [
        { id: 'opt1', text: 'Azure SQL Managed Instance' },
        { id: 'opt2', text: 'Azure Cosmos DB' },
        { id: 'opt3', text: 'Azure Synapse Analytics' },
      ],
      correctAnswers: ['opt1'],
      explanation: 'Azure SQL Managed Instance fornece 100% de compatibilidade de superfície com o mecanismo SQL Server tradicional.',
      sourceQuestionNumber: 15,
    },
  },
  {
    id: 'q2',
    userId: 'user_review_test',
    questionId: 'q2',
    certification: 'DP-900',
    topic: 'Non-Relational Data on Azure',
    questionText: 'Azure Cosmos DB é um banco de dados NoSQL distribuído globalmente.',
    questionType: 'yes_no_grid',
    flagged_for_review: true,
    status: 'resolved',
    flaggedAt: '2026-08-17T13:00:00Z',
    resolvedAt: '2026-08-17T14:00:00Z',
    sourceQuestionNumber: 30,
    questionSnapshot: {
      id: 'q2',
      certification: 'DP-900',
      topic: 'Non-Relational Data on Azure',
      questionType: 'yes_no_grid',
      questionText: 'Avalie a afirmação sobre Azure Cosmos DB:',
      statements: [
        { id: 's1', text: 'Cosmos DB garante latência de milissegundos de um dígito no percentil 99.' },
      ],
      correctAnswers: { s1: 'Yes' },
      explanation: 'Cosmos DB oferece SLAs de latência inferior a 10ms para leituras e gravações indexadas.',
      sourceQuestionNumber: 30,
    },
  },
  {
    id: 'q3',
    userId: 'user_review_test',
    questionId: 'q3',
    certification: 'DP-900',
    topic: 'Analytics Workloads on Azure',
    questionText: 'Qual componente do Azure Synapse executa consultas Spark gerenciadas?',
    questionType: 'single_choice',
    flagged_for_review: true,
    status: 'pending',
    flaggedAt: '2026-08-17T14:30:00Z',
    sourceQuestionNumber: 42,
    questionSnapshot: {
      id: 'q3',
      certification: 'DP-900',
      topic: 'Analytics Workloads on Azure',
      questionType: 'single_choice',
      questionText: 'Qual componente do Azure Synapse executa consultas Spark gerenciadas?',
      options: [
        { id: 'optA', text: 'Apache Spark Pool' },
        { id: 'optB', text: 'Dedicated SQL Pool' },
      ],
      correctAnswers: ['optA'],
      explanation: 'Apache Spark Pool no Synapse permite processamento em memória e big data em larga escala.',
      sourceQuestionNumber: 42,
    },
  },
];

describe('ReviewScreen — Área de Gestão e Reprocessamento de Questões Marcadas', () => {
  const userId = 'user_review_test';

  beforeEach(() => {
    localStorage.clear();
    saveLocalReviewItems(mockReviewItems, userId);
    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();
  });

  it('renders empty global state when no review items are saved', async () => {
    saveLocalReviewItems([], userId);
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-empty-global')).toBeInTheDocument();
    }, { timeout: 6000 });
    expect(screen.getByText(/Nenhuma questão no Caderno de Revisão/i)).toBeInTheDocument();
  });

  it('renders centralized repository with metrics, metadata, domain and status', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    // Wait for items to load
    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    // Check KPI strip
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1); // Total
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1); // Pending
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1); // Resolved



    // Check review cards
    expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    expect(screen.getByTestId('review-card-q2')).toBeInTheDocument();

    // Check metadata tags
    expect(screen.getByTestId('status-badge-q1')).toHaveTextContent('Pendente');
    expect(screen.getByTestId('status-badge-q2')).toHaveTextContent('Concluída / Dominada');
  });

  it('filters items by status (Todas, Pendentes, Concluídas)', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    // Click "Pendentes" filter tab
    fireEvent.click(screen.getByTestId('filter-status-pending'));

    expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    expect(screen.getByTestId('review-card-q3')).toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q2')).not.toBeInTheDocument();

    // Click "Concluídas" filter tab
    fireEvent.click(screen.getByTestId('filter-status-resolved'));

    expect(screen.getByTestId('review-card-q2')).toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q3')).not.toBeInTheDocument();
  });

  it('filters items by domain/topic selector', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const topicSelect = screen.getByTestId('filter-topic-select');
    fireEvent.change(topicSelect, { target: { value: 'Analytics Workloads on Azure' } });

    expect(screen.getByTestId('review-card-q3')).toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q2')).not.toBeInTheDocument();
  });

  it('filters items by text search input', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const searchInput = screen.getByTestId('search-review-input');
    fireEvent.change(searchInput, { target: { value: 'Cosmos' } });

    expect(screen.getByTestId('review-card-q2')).toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('review-card-q3')).not.toBeInTheDocument();
  });

  it('handles isolated retry execution with real-time feedback without touching exam_attempts', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const card = screen.getByTestId('review-card-q1');

    // Select the correct option inside card
    const correctOption = within(card).getByText('Azure SQL Managed Instance');
    fireEvent.click(correctOption);

    // Click "Verificar Resposta"
    const checkBtn = within(card).getByTestId('check-answer-btn-q1');
    fireEvent.click(checkBtn);

    // Verify instant feedback badge
    await waitFor(() => {
      expect(within(card).getByTestId('result-badge-q1')).toHaveTextContent('Resposta Correta');
    });

    // Verify explanation is automatically revealed
    expect(within(card).getByTestId('explanation-panel-q1')).toBeInTheDocument();
    expect(
      within(card).getByText(/Azure SQL Managed Instance fornece 100% de compatibilidade/i)
    ).toBeInTheDocument();
  });

  it('allows on-demand toggle of pedagogical justification and conceptual explanation', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const card = screen.getByTestId('review-card-q1');
    const toggleExplanationBtn = within(card).getByTestId('toggle-explanation-btn-q1');

    // Initially explanation is closed
    expect(within(card).queryByTestId('explanation-panel-q1')).not.toBeInTheDocument();

    // Toggle on demand
    fireEvent.click(toggleExplanationBtn);
    expect(within(card).getByTestId('explanation-panel-q1')).toBeInTheDocument();
    expect(
      within(card).getByText(/Azure SQL Managed Instance fornece 100% de compatibilidade/i)
    ).toBeInTheDocument();

    // Toggle close
    fireEvent.click(toggleExplanationBtn);
    expect(within(card).queryByTestId('explanation-panel-q1')).not.toBeInTheDocument();
  });

  it('manages question lifecycle: transitions status from pending to resolved (Dominada) and vice versa', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const card = screen.getByTestId('review-card-q1');
    const toggleStatusBtn = within(card).getByTestId('toggle-status-btn-q1');

    // Question 1 starts pending
    expect(within(card).getByTestId('status-badge-q1')).toHaveTextContent('Pendente');

    // Click to conclude / mark as mastered
    fireEvent.click(toggleStatusBtn);

    await waitFor(() => {
      expect(within(card).getByTestId('status-badge-q1')).toHaveTextContent('Concluída / Dominada');
    });

    // Reopen as pending
    fireEvent.click(within(card).getByTestId('toggle-status-btn-q1'));

    await waitFor(() => {
      expect(within(card).getByTestId('status-badge-q1')).toHaveTextContent('Pendente');
    });
  });

  it('unflags and removes an item from the review queue upon confirmation', async () => {
    render(<ReviewScreen onReturnHub={() => {}} />);

    await waitFor(() => {
      expect(screen.getByTestId('review-card-q1')).toBeInTheDocument();
    });

    const card = screen.getByTestId('review-card-q1');
    const unflagBtn = within(card).getByTestId('unflag-btn-q1');

    fireEvent.click(unflagBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('review-card-q1')).not.toBeInTheDocument();
    });
  });

  it('triggers focused practice session when clicking "Praticar Todas as Pendentes"', async () => {
    const handleStartFocusedPractice = vi.fn();
    render(
      <ReviewScreen
        onReturnHub={() => {}}
        onStartFocusedPractice={handleStartFocusedPractice}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-pending-btn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('practice-pending-btn'));

    expect(handleStartFocusedPractice).toHaveBeenCalledTimes(1);
    const passedQuestions = handleStartFocusedPractice.mock.calls[0][0];
    expect(passedQuestions.length).toBe(2); // q1 and q3 are pending
  });
});
