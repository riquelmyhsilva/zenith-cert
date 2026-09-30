import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { updateQuestionNeedsReview } from '../../lib/questionService';
import type { Question } from '@zenith-cert/shared';

export interface AdminReviewToggleProps {
  questionId: string;
  certification?: string;
  needsReview?: boolean;
  size?: 'sm' | 'md';
  onToggle?: (newValue: boolean) => void;
  className?: string;
}

export const AdminReviewToggle: React.FC<AdminReviewToggleProps> = ({
  questionId,
  certification = 'DP-900',
  needsReview = false,
  size = 'md',
  onToggle,
  className = '',
}) => {
  const [isFlagged, setIsFlagged] = useState<boolean>(Boolean(needsReview));
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Safely attempt to get queryClient if inside QueryClientProvider
  let queryClient: ReturnType<typeof useQueryClient> | null = null;
  try {
    queryClient = useQueryClient();
  } catch {
    queryClient = null;
  }

  useEffect(() => {
    setIsFlagged(Boolean(needsReview));
  }, [needsReview]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!questionId || isSaving) return;

    const nextValue = !isFlagged;
    const prevValue = isFlagged;

    // Optimistic UI update
    setIsFlagged(nextValue);
    onToggle?.(nextValue);

    // Optimistic React Query cache update
    if (queryClient) {
      queryClient.setQueryData<Question[]>(['questions', certification], (old) => {
        if (!old) return old;
        return old.map((q) => (q.id === questionId ? { ...q, needsReview: nextValue } : q));
      });
    }

    setIsSaving(true);
    try {
      await updateQuestionNeedsReview(questionId, nextValue);
    } catch (err) {
      console.error('[AdminReviewToggle] Failed to update needsReview in Firestore:', err);
      // Rollback on error
      setIsFlagged(prevValue);
      onToggle?.(prevValue);
      if (queryClient) {
        queryClient.setQueryData<Question[]>(['questions', certification], (old) => {
          if (!old) return old;
          return old.map((q) => (q.id === questionId ? { ...q, needsReview: prevValue } : q));
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const isSmall = size === 'sm';

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isFlagged}
      data-testid="admin-review-toggle"
      data-checked={isFlagged ? 'true' : 'false'}
      title={isFlagged ? 'Questão marcada para revisão (Admin)' : 'Marcar questão para revisão técnica (Admin)'}
      onClick={handleToggle}
      disabled={isSaving || !questionId}
      className={`font-mono font-semibold transition-all duration-150 inline-flex items-center select-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-text-primary ${
        isSmall
          ? 'text-[10px] px-1.5 py-0.5 rounded gap-1'
          : 'text-xs px-2 py-0.5 rounded-badge gap-1.5'
      } ${
        isFlagged
          ? 'bg-text-primary text-bg border border-text-primary shadow-sm'
          : 'bg-surface-secondary border border-border text-text-secondary hover:text-text-primary hover:border-text-secondary'
      } ${isSaving ? 'opacity-70 cursor-wait' : ''} ${className}`}
    >
      {isFlagged ? (
        <svg
          className={`${isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} fill-current shrink-0`}
          viewBox="0 0 24 24"
        >
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : (
        <svg
          className={`${isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-current shrink-0`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      )}
      <span className={`uppercase tracking-wider ${isSmall ? 'text-[9px]' : 'text-[10px]'}`}>
        REVISAR
      </span>
    </button>
  );
};
