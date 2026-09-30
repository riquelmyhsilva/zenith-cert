import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminReviewToggle } from '../components/ui/AdminReviewToggle';
import { updateQuestionNeedsReview } from '../lib/questionService';
import { ExamScreen } from '../screens/ExamScreen';
import { QuestionResultItem } from '../components/results/QuestionResultItem';
import { ReviewCard } from '../components/review/ReviewCard';
import type { ExamConfig, SingleChoiceQuestion, ReviewItem } from '@zenith-cert/shared';

// Mock firestore updateDoc and doc
vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, collectionName, id) => ({ collectionName, id })),
  updateDoc: vi.fn(),
  collection: vi.fn(),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'firestore-mock' },
  auth: { currentUser: { uid: 'admin-user' } },
}));

describe('Admin Review Toggle (Marcar para revisão)', () => {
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

  describe('questionService: updateQuestionNeedsReview', () => {
    it('calls updateDoc with the question doc reference and partial needsReview payload', async () => {
      const { updateDoc, doc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      await updateQuestionNeedsReview('q-dp900-101', true);

      expect(doc).toHaveBeenCalledWith({ type: 'firestore-mock' }, 'questions', 'q-dp900-101');
      expect(updateDoc).toHaveBeenCalledWith(
        { collectionName: 'questions', id: 'q-dp900-101' },
        { needsReview: true }
      );
    });

    it('handles setting needsReview to false', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      await updateQuestionNeedsReview('q-dp900-101', false);

      expect(updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        { needsReview: false }
      );
    });

    it('throws an error if questionId is empty', async () => {
      await expect(updateQuestionNeedsReview('', true)).rejects.toThrow(
        'ID da questão não fornecido'
      );
    });
  });

  describe('AdminReviewToggle Component', () => {
    it('renders in unmarked (outline) state when needsReview is false or undefined', () => {
      renderWithQueryClient(
        <AdminReviewToggle
          questionId="q-101"
          needsReview={false}
        />
      );

      const toggleBtn = screen.getByTestId('admin-review-toggle');
      expect(toggleBtn).toBeInTheDocument();
      expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
      expect(toggleBtn).toHaveAttribute('data-checked', 'false');
      expect(toggleBtn).toHaveTextContent('REVISAR');
      expect(toggleBtn.className).toContain('bg-surface-secondary');
    });

    it('renders in marked (solid ink-fill) state when needsReview is true', () => {
      renderWithQueryClient(
        <AdminReviewToggle
          questionId="q-101"
          needsReview={true}
        />
      );

      const toggleBtn = screen.getByTestId('admin-review-toggle');
      expect(toggleBtn).toBeInTheDocument();
      expect(toggleBtn).toHaveAttribute('aria-checked', 'true');
      expect(toggleBtn).toHaveAttribute('data-checked', 'true');
      expect(toggleBtn.className).toContain('bg-text-primary text-bg');
    });

    it('toggles state optimistically and triggers onToggle callback on click', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      const onToggleMock = vi.fn();

      renderWithQueryClient(
        <AdminReviewToggle
          questionId="q-101"
          needsReview={false}
          onToggle={onToggleMock}
        />
      );

      const toggleBtn = screen.getByTestId('admin-review-toggle');
      fireEvent.click(toggleBtn);

      // Optimistic update
      expect(toggleBtn).toHaveAttribute('aria-checked', 'true');
      expect(onToggleMock).toHaveBeenCalledWith(true);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          { needsReview: true }
        );
      });
    });

    it('reverts optimistic update on network / Firestore error', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockRejectedValueOnce(new Error('Permission denied'));

      const onToggleMock = vi.fn();

      renderWithQueryClient(
        <AdminReviewToggle
          questionId="q-101"
          needsReview={false}
          onToggle={onToggleMock}
        />
      );

      const toggleBtn = screen.getByTestId('admin-review-toggle');
      fireEvent.click(toggleBtn);

      // Initially optimistic
      expect(toggleBtn).toHaveAttribute('aria-checked', 'true');

      // Reverts after error
      await waitFor(() => {
        expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
      });
      expect(onToggleMock).toHaveBeenLastCalledWith(false);
    });
  });

  describe('Integration in Screens and Items', () => {
    const mockQuestion: SingleChoiceQuestion = {
      id: 'q-101',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Qual opção descreve o Azure SQL Database?',
      sourceQuestionNumber: 42,
      needsReview: true,
      explanation: 'Explicação do Azure SQL Database',
      options: [
        { id: 'opt-a', text: 'PaaS' },
        { id: 'opt-b', text: 'IaaS' },
      ],
      correctAnswers: ['opt-a'],
    };

    const config: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 60,
      certification: 'DP-900',
    };

    it('ExamScreen renders AdminReviewToggle when isAdmin is true', () => {
      renderWithQueryClient(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const toggle = screen.getByTestId('admin-review-toggle');
      expect(toggle).toBeInTheDocument();
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('ExamScreen does NOT render AdminReviewToggle when isAdmin is false', () => {
      renderWithQueryClient(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-review-toggle')).toBeNull();
    });

    it('QuestionResultItem renders AdminReviewToggle when isAdmin is true', () => {
      renderWithQueryClient(
        <QuestionResultItem
          question={mockQuestion}
          questionIndex={0}
          userAnswer="opt-a"
          isFlagged={false}
          isExpanded={false}
          isAdmin={true}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      const toggle = screen.getByTestId('admin-review-toggle');
      expect(toggle).toBeInTheDocument();
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('QuestionResultItem does NOT render AdminReviewToggle when isAdmin is false', () => {
      renderWithQueryClient(
        <QuestionResultItem
          question={mockQuestion}
          questionIndex={0}
          userAnswer="opt-a"
          isFlagged={false}
          isExpanded={false}
          isAdmin={false}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-review-toggle')).toBeNull();
    });

    it('ReviewCard renders AdminReviewToggle when isAdmin is true', () => {
      const mockReviewItem: ReviewItem = {
        id: 'rev-1',
        userId: 'admin-user',
        questionId: 'q-101',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Qual opção descreve o Azure SQL Database?',
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        sourceQuestionNumber: 42,
        questionSnapshot: mockQuestion,
      };

      renderWithQueryClient(
        <ReviewCard
          item={mockReviewItem}
          itemNumber={1}
          isAdmin={true}
          onUnflag={vi.fn().mockResolvedValue(undefined)}
          onToggleStatus={vi.fn().mockResolvedValue(undefined)}
          onSubmitAnswer={vi.fn().mockResolvedValue(undefined)}
        />
      );

      const toggle = screen.getByTestId('admin-review-toggle');
      expect(toggle).toBeInTheDocument();
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('ReviewCard does NOT render AdminReviewToggle when isAdmin is false', () => {
      const mockReviewItem: ReviewItem = {
        id: 'rev-1',
        userId: 'user-1',
        questionId: 'q-101',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Qual opção descreve o Azure SQL Database?',
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        sourceQuestionNumber: 42,
        questionSnapshot: mockQuestion,
      };

      renderWithQueryClient(
        <ReviewCard
          item={mockReviewItem}
          itemNumber={1}
          isAdmin={false}
          onUnflag={vi.fn().mockResolvedValue(undefined)}
          onToggleStatus={vi.fn().mockResolvedValue(undefined)}
          onSubmitAnswer={vi.fn().mockResolvedValue(undefined)}
        />
      );

      expect(screen.queryByTestId('admin-review-toggle')).toBeNull();
    });
  });
});
