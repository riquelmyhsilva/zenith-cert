import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ExamScreen } from '../screens/ExamScreen';
import { ReviewCard } from '../components/review/ReviewCard';
import { QuestionResultItem } from '../components/results/QuestionResultItem';
import type { SingleChoiceQuestion, ReviewItem, ExamConfig } from '@zenith-cert/shared';

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, collectionName, id) => ({ collectionName, id })),
  updateDoc: vi.fn(),
  getDoc: vi.fn(),
  collection: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'firestore-mock' },
  storage: { type: 'storage-mock' },
  auth: { currentUser: { uid: 'user-123', email: 'user@zenith.cert' } },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'user-123', email: 'user@zenith.cert' },
    isAdmin: false,
    loading: false,
  }),
}));

describe('Question Statement Image Rendering', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
  };

  const sampleQuestionWithImage: SingleChoiceQuestion = {
    id: 'q-img-1',
    certification: 'DP-900',
    topic: 'core data concepts',
    explanation: 'Explicação sobre DER.',
    questionType: 'single_choice',
    questionText: 'Qual é o tipo de diagrama exibido na imagem?',
    imageUrl: 'https://firebasestorage.googleapis.com/v0/b/bucket/o/question-images%2Fq1%2Fdiag.png?alt=media',
    imageAlt: 'Diagrama Entidade-Relacionamento',
    options: [
      { id: 'opt1', text: 'Modelo Relacional (DER)' },
      { id: 'opt2', text: 'Pipeline de Stream' },
    ],
    correctAnswers: ['opt1'],
  };

  const sampleQuestionWithoutImage: SingleChoiceQuestion = {
    id: 'q-noimg-1',
    certification: 'DP-900',
    topic: 'core data concepts',
    explanation: 'Explicação texto puro.',
    questionType: 'single_choice',
    questionText: 'Pergunta puramente em texto sem imagem.',
    options: [
      { id: 'opt1', text: 'Opção A' },
      { id: 'opt2', text: 'Opção B' },
    ],
    correctAnswers: ['opt1'],
  };

  const examConfig: ExamConfig = { mode: 'study', timeLimitMinutes: 0 };

  describe('ExamScreen Image Rendering', () => {
    it('renders image with correct src and alt attributes when question has imageUrl', () => {
      renderWithProviders(
        <ExamScreen
          questions={[sampleQuestionWithImage]}
          config={examConfig}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const imgContainer = screen.getByTestId('question-image-container');
      expect(imgContainer).toBeInTheDocument();

      const img = screen.getByTestId('question-image');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', sampleQuestionWithImage.imageUrl);
      expect(img).toHaveAttribute('alt', sampleQuestionWithImage.imageAlt);
    });

    it('does not render question image container when question does not have imageUrl', () => {
      renderWithProviders(
        <ExamScreen
          questions={[sampleQuestionWithoutImage]}
          config={examConfig}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.queryByTestId('question-image-container')).not.toBeInTheDocument();
    });
  });

  describe('ReviewCard Image Rendering', () => {
    it('renders image inside ReviewCard when review item has imageUrl', () => {
      const reviewItem: ReviewItem = {
        questionId: 'q-img-1',
        topic: 'core data concepts',
        questionText: sampleQuestionWithImage.questionText,
        imageUrl: sampleQuestionWithImage.imageUrl,
        imageAlt: sampleQuestionWithImage.imageAlt,
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        userId: 'user-123',
        questionSnapshot: sampleQuestionWithImage,
      };

      renderWithProviders(
        <ReviewCard
          item={reviewItem}
          itemNumber={1}
          isAdmin={false}
          onUnflag={vi.fn()}
          onToggleStatus={vi.fn()}
          onSubmitAnswer={vi.fn()}
        />
      );

      const img = screen.getByTestId('question-image');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', sampleQuestionWithImage.imageUrl);
      expect(img).toHaveAttribute('alt', sampleQuestionWithImage.imageAlt);
    });

    it('does not render image inside ReviewCard when question has no imageUrl', () => {
      const reviewItem: ReviewItem = {
        questionId: 'q-noimg-1',
        topic: 'core data concepts',
        questionText: sampleQuestionWithoutImage.questionText,
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        userId: 'user-123',
        questionSnapshot: sampleQuestionWithoutImage,
      };

      renderWithProviders(
        <ReviewCard
          item={reviewItem}
          itemNumber={1}
          isAdmin={false}
          onUnflag={vi.fn()}
          onToggleStatus={vi.fn()}
          onSubmitAnswer={vi.fn()}
        />
      );

      expect(screen.queryByTestId('question-image-container')).not.toBeInTheDocument();
    });
  });

  describe('QuestionResultItem Image Rendering', () => {
    it('renders image when QuestionResultItem is expanded and question has imageUrl', () => {
      renderWithProviders(
        <QuestionResultItem
          question={sampleQuestionWithImage}
          questionIndex={0}
          isFlagged={false}
          isExpanded={true}
          isAdmin={false}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      const img = screen.getByTestId('question-image');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', sampleQuestionWithImage.imageUrl);
      expect(img).toHaveAttribute('alt', sampleQuestionWithImage.imageAlt);
    });

    it('does not render image when QuestionResultItem is collapsed', () => {
      renderWithProviders(
        <QuestionResultItem
          question={sampleQuestionWithImage}
          questionIndex={0}
          isFlagged={false}
          isExpanded={false}
          isAdmin={false}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      expect(screen.queryByTestId('question-image-container')).not.toBeInTheDocument();
    });
  });
});
