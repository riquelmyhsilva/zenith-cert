import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReportFeedbackModal } from '../components/ui/ReportFeedbackModal';
import { ReportFeedbackButton } from '../components/ui/ReportFeedbackButton';
import { ExamScreen } from '../screens/ExamScreen';
import { QuestionResultItem } from '../components/results/QuestionResultItem';
import { ReviewCard } from '../components/review/ReviewCard';
import * as feedbackService from '../lib/feedbackService';
import type { ExamConfig, SingleChoiceQuestion, ReviewItem } from '@zenith-cert/shared';

vi.mock('../lib/firebase', () => ({
  db: { type: 'firestore-mock' },
  auth: { currentUser: { uid: 'student-uid-1', email: 'student@example.com' } },
}));

describe('Report Feedback UI Components & Screen Integrations', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  const renderWithQueryClient = (ui: React.ReactElement) => {
    return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
  };

  const mockQuestion: SingleChoiceQuestion = {
    id: 'q-dp900-feedback-1',
    certification: 'DP-900',
    topic: 'Relational Data',
    questionType: 'single_choice',
    questionText: 'Qual serviço Azure é totalmente compatível com PostgreSQL?',
    explanation: 'Azure Database for PostgreSQL é o serviço gerenciado correspondente.',
    options: [
      { id: 'opt-a', text: 'Azure Synapse Analytics' },
      { id: 'opt-b', text: 'Azure Database for PostgreSQL' },
      { id: 'opt-c', text: 'Azure Cosmos DB' },
      { id: 'opt-d', text: 'Azure SQL Database' },
    ],
    correctAnswers: ['opt-b'],
  };

  describe('ReportFeedbackModal', () => {
    it('renders category options and form controls when open', () => {
      render(
        <ReportFeedbackModal
          isOpen={true}
          onClose={vi.fn()}
          questionId="q-dp900-feedback-1"
        />
      );

      expect(screen.getByText('Relatar Erro na Questão')).toBeInTheDocument();
      expect(screen.getByText('Formatação / Layout')).toBeInTheDocument();
      expect(screen.getByText('Erro no enunciado')).toBeInTheDocument();
      expect(screen.getByText('Problema na imagem')).toBeInTheDocument();
      expect(screen.getByText('Gabarito incorreto')).toBeInTheDocument();
      expect(screen.getByText('Outro motivo')).toBeInTheDocument();
      expect(screen.getByTestId('feedback-description-textarea')).toBeInTheDocument();
      expect(screen.getByTestId('submit-feedback-btn')).toBeInTheDocument();
    });

    it('submits feedback successfully and displays confirmation message', async () => {
      const submitSpy = vi.spyOn(feedbackService, 'submitQuestionFeedback').mockResolvedValueOnce('feedback-123');
      const onSuccessMock = vi.fn();
      const onCloseMock = vi.fn();

      render(
        <ReportFeedbackModal
          isOpen={true}
          onClose={onCloseMock}
          questionId="q-dp900-feedback-1"
          onSuccess={onSuccessMock}
        />
      );

      // Select 'Gabarito incorreto'
      const answerCategory = screen.getByTestId('feedback-category-option-answer');
      fireEvent.click(answerCategory);

      // Type description
      const textarea = screen.getByTestId('feedback-description-textarea');
      fireEvent.change(textarea, { target: { value: 'A explicação diz uma coisa e a alternativa outra.' } });

      // Click submit
      const submitBtn = screen.getByTestId('submit-feedback-btn');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(submitSpy).toHaveBeenCalledWith({
          questionId: 'q-dp900-feedback-1',
          category: 'answer',
          description: 'A explicação diz uma coisa e a alternativa outra.',
        });
      });

      expect(onSuccessMock).toHaveBeenCalledTimes(1);
      expect(await screen.findByTestId('feedback-success-message')).toBeInTheDocument();
      expect(screen.getByText('Relato enviado com sucesso!')).toBeInTheDocument();
    });

    it('displays error message if submission fails', async () => {
      vi.spyOn(feedbackService, 'submitQuestionFeedback').mockRejectedValueOnce(
        new Error('Permissão negada no Firestore')
      );

      render(
        <ReportFeedbackModal
          isOpen={true}
          onClose={vi.fn()}
          questionId="q-dp900-feedback-1"
        />
      );

      const submitBtn = screen.getByTestId('submit-feedback-btn');
      fireEvent.click(submitBtn);

      expect(await screen.findByTestId('feedback-error-banner')).toBeInTheDocument();
      expect(screen.getByText('Permissão negada no Firestore')).toBeInTheDocument();
    });
  });

  describe('ReportFeedbackButton', () => {
    it('opens modal on click', () => {
      render(<ReportFeedbackButton questionId="q-dp900-feedback-1" />);

      const btn = screen.getByTestId('report-feedback-btn-q-dp900-feedback-1');
      expect(btn).toBeInTheDocument();
      expect(btn).toHaveTextContent('Relatar erro');

      fireEvent.click(btn);

      expect(screen.getByText('Relatar Erro na Questão')).toBeInTheDocument();
    });
  });

  describe('Integration in ExamScreen', () => {
    it('renders report feedback button inside question card', () => {
      const mockConfig: ExamConfig = {
        mode: 'official',
        timeLimitMinutes: 45,
        certification: 'DP-900',
      };

      renderWithQueryClient(
        <ExamScreen
          questions={[mockQuestion]}
          config={mockConfig}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const feedbackBtn = screen.getByTestId('report-feedback-btn-q-dp900-feedback-1');
      expect(feedbackBtn).toBeInTheDocument();
      expect(feedbackBtn).toHaveTextContent('Relatar erro');
    });
  });

  describe('Integration in ReviewCard', () => {
    it('renders report feedback button in action bar', () => {
      const mockReviewItem: ReviewItem = {
        userId: 'student-uid-1',
        questionId: 'q-dp900-feedback-1',
        certification: 'DP-900',
        topic: 'Relational Data',
        questionText: mockQuestion.questionText,
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        questionSnapshot: mockQuestion,
      };

      renderWithQueryClient(
        <ReviewCard
          item={mockReviewItem}
          itemNumber={1}
          onUnflag={vi.fn()}
          onToggleStatus={vi.fn()}
          onSubmitAnswer={vi.fn()}
        />
      );

      const feedbackBtn = screen.getByTestId('report-feedback-btn-q-dp900-feedback-1');
      expect(feedbackBtn).toBeInTheDocument();
    });
  });

  describe('Integration in QuestionResultItem', () => {
    it('renders report feedback button when question is expanded', () => {
      renderWithQueryClient(
        <QuestionResultItem
          question={mockQuestion}
          questionIndex={0}
          userAnswer="opt-b"
          isFlagged={false}
          isExpanded={true}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      const feedbackBtn = screen.getByTestId('report-feedback-btn-q-dp900-feedback-1');
      expect(feedbackBtn).toBeInTheDocument();
    });
  });
});
