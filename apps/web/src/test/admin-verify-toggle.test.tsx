import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminVerifyToggle } from '../components/ui/AdminVerifyToggle';
import { updateQuestionVerifiedStatus } from '../lib/questionService';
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
  auth: { currentUser: { uid: 'admin-123', email: 'admin@zenith.com' } },
}));

describe('Admin Verify Toggle (Validado)', () => {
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

  describe('questionService: updateQuestionVerifiedStatus', () => {
    it('calls updateDoc with verifiedByAdmin: true, updatedAt and updatedBy', async () => {
      const { updateDoc, doc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      await updateQuestionVerifiedStatus('q-dp900-202', true, 'curator@zenith.com');

      expect(doc).toHaveBeenCalledWith({ type: 'firestore-mock' }, 'questions', 'q-dp900-202');
      expect(updateDoc).toHaveBeenCalledWith(
        { collectionName: 'questions', id: 'q-dp900-202' },
        expect.objectContaining({
          verifiedByAdmin: true,
          updatedBy: 'curator@zenith.com',
          updatedAt: expect.any(String),
        })
      );
    });

    it('calls updateDoc with verifiedByAdmin: false and updates audit metadata', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      await updateQuestionVerifiedStatus('q-dp900-202', false, 'admin@zenith.com');

      expect(updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          verifiedByAdmin: false,
          updatedBy: 'admin@zenith.com',
          updatedAt: expect.any(String),
        })
      );
    });

    it('throws error if questionId is empty', async () => {
      await expect(updateQuestionVerifiedStatus('', true)).rejects.toThrow(
        'ID da questão não fornecido'
      );
    });
  });

  describe('AdminVerifyToggle Component', () => {
    it('renders in unmarked (outline) state when verifiedByAdmin is false or undefined', () => {
      renderWithQueryClient(
        <AdminVerifyToggle
          questionId="q-202"
          verifiedByAdmin={false}
        />
      );

      const toggleBtn = screen.getByTestId('admin-verify-toggle');
      expect(toggleBtn).toBeInTheDocument();
      expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
      expect(toggleBtn).toHaveAttribute('data-checked', 'false');
      expect(toggleBtn).toHaveTextContent('VALIDADO');
      expect(toggleBtn.className).toContain('bg-surface-secondary');
    });

    it('renders in marked (solid ink-fill) state when verifiedByAdmin is true', () => {
      renderWithQueryClient(
        <AdminVerifyToggle
          questionId="q-202"
          verifiedByAdmin={true}
        />
      );

      const toggleBtn = screen.getByTestId('admin-verify-toggle');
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
        <AdminVerifyToggle
          questionId="q-202"
          verifiedByAdmin={false}
          onToggle={onToggleMock}
        />
      );

      const toggleBtn = screen.getByTestId('admin-verify-toggle');
      fireEvent.click(toggleBtn);

      // Optimistic update
      expect(toggleBtn).toHaveAttribute('aria-checked', 'true');
      expect(onToggleMock).toHaveBeenCalledWith(true);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            verifiedByAdmin: true,
            updatedBy: 'admin@zenith.com',
          })
        );
      });
    });

    it('demonstrates independence with needsReview (toggling verifiedByAdmin does not mutate needsReview)', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      const onToggleMock = vi.fn();

      renderWithQueryClient(
        <AdminVerifyToggle
          questionId="q-202"
          verifiedByAdmin={false}
          onToggle={onToggleMock}
        />
      );

      const toggleBtn = screen.getByTestId('admin-verify-toggle');
      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalled();
        const payload = (updateDoc as any).mock.calls[0][1];
        expect(payload.verifiedByAdmin).toBe(true);
        expect(payload.needsReview).toBeUndefined();
      });
    });

    it('reverts optimistic update on Firestore error', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockRejectedValueOnce(new Error('Permission denied'));

      const onToggleMock = vi.fn();

      renderWithQueryClient(
        <AdminVerifyToggle
          questionId="q-202"
          verifiedByAdmin={false}
          onToggle={onToggleMock}
        />
      );

      const toggleBtn = screen.getByTestId('admin-verify-toggle');
      fireEvent.click(toggleBtn);

      expect(toggleBtn).toHaveAttribute('aria-checked', 'true');

      await waitFor(() => {
        expect(toggleBtn).toHaveAttribute('aria-checked', 'false');
      });
      expect(onToggleMock).toHaveBeenLastCalledWith(false);
    });
  });

  describe('Integration in Screens and Items', () => {
    const mockQuestion: SingleChoiceQuestion = {
      id: 'q-202',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Qual opção descreve o Azure SQL Database?',
      sourceQuestionNumber: 42,
      needsReview: false,
      verifiedByAdmin: true,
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

    it('ExamScreen renders AdminVerifyToggle alongside Review and Edit buttons when isAdmin is true', () => {
      renderWithQueryClient(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const verifyToggle = screen.getByTestId('admin-verify-toggle');
      expect(verifyToggle).toBeInTheDocument();
      expect(verifyToggle).toHaveAttribute('aria-checked', 'true');

      // Cluster siblings
      expect(screen.getByTestId('admin-review-toggle')).toBeInTheDocument();
      expect(screen.getByTestId('admin-edit-question-button')).toBeInTheDocument();
    });

    it('ExamScreen does NOT render AdminVerifyToggle when isAdmin is false', () => {
      renderWithQueryClient(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-verify-toggle')).toBeNull();
    });

    it('QuestionResultItem renders AdminVerifyToggle in cluster when isAdmin is true', () => {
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

      const verifyToggle = screen.getByTestId('admin-verify-toggle');
      expect(verifyToggle).toBeInTheDocument();
      expect(verifyToggle).toHaveAttribute('aria-checked', 'true');
    });

    it('QuestionResultItem does NOT render AdminVerifyToggle when isAdmin is false', () => {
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

      expect(screen.queryByTestId('admin-verify-toggle')).toBeNull();
    });

    it('ReviewCard renders AdminVerifyToggle when isAdmin is true', () => {
      const mockReviewItem: ReviewItem = {
        id: 'rev-1',
        userId: 'admin-123',
        questionId: 'q-202',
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

      const verifyToggle = screen.getByTestId('admin-verify-toggle');
      expect(verifyToggle).toBeInTheDocument();
      expect(verifyToggle).toHaveAttribute('aria-checked', 'true');
    });

    it('ReviewCard does NOT render AdminVerifyToggle when isAdmin is false', () => {
      const mockReviewItem: ReviewItem = {
        id: 'rev-1',
        userId: 'user-1',
        questionId: 'q-202',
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

      expect(screen.queryByTestId('admin-verify-toggle')).toBeNull();
    });
  });
});
