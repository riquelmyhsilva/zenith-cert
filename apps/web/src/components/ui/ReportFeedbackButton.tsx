import React, { useState } from 'react';
import { ReportFeedbackModal } from './ReportFeedbackModal';

export interface ReportFeedbackButtonProps {
  questionId?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export const ReportFeedbackButton: React.FC<ReportFeedbackButtonProps> = ({
  questionId,
  className = '',
  size = 'md',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [justSent, setJustSent] = useState(false);

  if (!questionId) return null;

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsModalOpen(true);
  };

  const handleSuccess = () => {
    setJustSent(true);
    setTimeout(() => {
      setJustSent(false);
    }, 4000);
  };

  const isSmall = size === 'sm';

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        data-testid={`report-feedback-btn-${questionId}`}
        title="Relatar erro ou problema nesta questão"
        className={`font-sans transition-colors inline-flex items-center gap-1 select-none cursor-pointer rounded-badge border border-border bg-surface hover:bg-surface-secondary text-text-tertiary hover:text-text-primary ${
          isSmall ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'
        } ${justSent ? 'border-correct-text/40 text-correct-text' : ''} ${className}`}
      >
        {justSent ? (
          <>
            <svg className="w-3 h-3 text-correct-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span className="font-medium">Relato enviado</span>
          </>
        ) : (
          <>
            <svg
              className="w-3 h-3 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
            <span>Relatar erro</span>
          </>
        )}
      </button>

      <ReportFeedbackModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        questionId={questionId}
        onSuccess={handleSuccess}
      />
    </>
  );
};
