import React, { useState } from 'react';
import { QuestionEditorModal } from './QuestionEditorModal';
import type { Question } from '@zenith-cert/shared';

export interface AdminEditQuestionButtonProps {
  question: Question;
  certification?: string;
  size?: 'sm' | 'md';
  className?: string;
  onSaved?: (updatedQuestion: Question) => void;
}

export const AdminEditQuestionButton: React.FC<AdminEditQuestionButtonProps> = ({
  question,
  certification = 'DP-900',
  size = 'md',
  className = '',
  onSaved,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const isSmall = size === 'sm';
  const supportedTypes = ['single_choice', 'multiple_choice', 'dropdown', 'yes_no_grid', 'drag_and_drop'];
  const isSupportedType = supportedTypes.includes(question?.questionType);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isSupportedType) return;
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        data-testid="admin-edit-question-button"
        data-question-type={question?.questionType}
        title={
          isSupportedType
            ? 'Editar enunciado, estrutura e gabarito (Admin)'
            : `Edição inline indisponível para questões do tipo ${question?.questionType}`
        }
        disabled={!isSupportedType}
        onClick={handleClick}
        className={`font-mono font-semibold transition-all duration-150 inline-flex items-center select-none focus:outline-none focus:ring-1 focus:ring-text-primary ${
          isSmall
            ? 'text-[10px] px-1.5 py-0.5 rounded gap-1'
            : 'text-xs px-2 py-0.5 rounded-badge gap-1.5'
        } ${
          isSupportedType
            ? 'bg-surface-secondary border border-border text-text-secondary hover:text-text-primary hover:border-text-secondary cursor-pointer'
            : 'bg-surface-secondary/40 border border-border/40 text-text-tertiary/50 cursor-not-allowed opacity-60'
        } ${className}`}
      >
        <svg
          className={`${isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-current shrink-0`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
        <span className={`uppercase tracking-wider ${isSmall ? 'text-[9px]' : 'text-[10px]'}`}>
          EDITAR
        </span>
      </button>

      {isOpen && isSupportedType && (
        <QuestionEditorModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          question={question}
          certification={question.certification || certification}
          onSaved={(updated) => {
            onSaved?.(updated);
          }}
        />
      )}
    </>
  );
};
