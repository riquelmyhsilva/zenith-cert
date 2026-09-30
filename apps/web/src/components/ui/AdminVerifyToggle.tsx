import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { updateQuestionVerifiedStatus } from '../../lib/questionService';
import { auth } from '../../lib/firebase';
import type { Question } from '@zenith-cert/shared';

export interface AdminVerifyToggleProps {
  questionId: string;
  certification?: string;
  verifiedByAdmin?: boolean;
  size?: 'sm' | 'md';
  onToggle?: (newValue: boolean) => void;
  className?: string;
}

export const AdminVerifyToggle: React.FC<AdminVerifyToggleProps> = ({
  questionId,
  certification = 'DP-900',
  verifiedByAdmin = false,
  size = 'md',
  onToggle,
  className = '',
}) => {
  const [isVerified, setIsVerified] = useState<boolean>(Boolean(verifiedByAdmin));
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Safely attempt to get queryClient if inside QueryClientProvider
  let queryClient: ReturnType<typeof useQueryClient> | null = null;
  try {
    queryClient = useQueryClient();
  } catch {
    queryClient = null;
  }

  useEffect(() => {
    setIsVerified(Boolean(verifiedByAdmin));
  }, [verifiedByAdmin]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!questionId || isSaving) return;

    const nextValue = !isVerified;
    const prevValue = isVerified;

    // Optimistic UI update
    setIsVerified(nextValue);
    onToggle?.(nextValue);

    // Optimistic React Query cache update
    if (queryClient) {
      queryClient.setQueryData<Question[]>(['questions', certification], (old) => {
        if (!old) return old;
        return old.map((q) => (q.id === questionId ? { ...q, verifiedByAdmin: nextValue } : q));
      });
    }

    setIsSaving(true);
    try {
      const userAuthor = auth?.currentUser?.email || auth?.currentUser?.uid || 'admin';
      await updateQuestionVerifiedStatus(questionId, nextValue, userAuthor);
    } catch (err) {
      console.error('[AdminVerifyToggle] Failed to update verifiedByAdmin in Firestore:', err);
      // Rollback on error
      setIsVerified(prevValue);
      onToggle?.(prevValue);
      if (queryClient) {
        queryClient.setQueryData<Question[]>(['questions', certification], (old) => {
          if (!old) return old;
          return old.map((q) => (q.id === questionId ? { ...q, verifiedByAdmin: prevValue } : q));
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
      aria-checked={isVerified}
      data-testid="admin-verify-toggle"
      data-checked={isVerified ? 'true' : 'false'}
      title={
        isVerified
          ? 'Questão validada e auditada por curador (Admin)'
          : 'Marcar questão como validada por curador (Admin)'
      }
      onClick={handleToggle}
      disabled={isSaving || !questionId}
      className={`font-mono font-semibold transition-all duration-150 inline-flex items-center select-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-text-primary ${
        isSmall
          ? 'text-[10px] px-1.5 py-0.5 rounded gap-1'
          : 'text-xs px-2 py-0.5 rounded-badge gap-1.5'
      } ${
        isVerified
          ? 'bg-text-primary text-bg border border-text-primary shadow-sm'
          : 'bg-surface-secondary border border-border text-text-secondary hover:text-text-primary hover:border-text-secondary'
      } ${isSaving ? 'opacity-70 cursor-wait' : ''} ${className}`}
    >
      {isVerified ? (
        <svg
          className={`${isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} fill-current shrink-0`}
          viewBox="0 0 24 24"
        >
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
        </svg>
      ) : (
        <svg
          className={`${isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-current shrink-0`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      )}
      <span className={`uppercase tracking-wider ${isSmall ? 'text-[9px]' : 'text-[10px]'}`}>
        VALIDADO
      </span>
    </button>
  );
};
