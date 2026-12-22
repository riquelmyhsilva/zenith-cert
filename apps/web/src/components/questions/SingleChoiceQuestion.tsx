import React from 'react';
import type { SingleChoiceQuestion as SingleChoiceType } from '@zenith-cert/shared';

interface SingleChoiceProps {
  question: SingleChoiceType;
  value?: string;
  onChange?: (val: string) => void;
  showFeedback?: boolean;
}

export const SingleChoiceQuestion: React.FC<SingleChoiceProps> = ({
  question,
  value,
  onChange,
  showFeedback = false,
}) => {
  const correctId = question.correctAnswers?.[0];

  return (
    <div className="flex flex-col gap-3" role="radiogroup" aria-label="Opções de resposta">
      {question.options.map((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        const isSelected = value === opt.id;
        const isCorrect = opt.id === correctId;

        let cardStyle = 'border-outline bg-surface text-text-primary hover:bg-surface-subtle hover:border-outline-strong';
        let markerStyle = 'border-outline-strong bg-surface text-text-primary';

        if (isSelected) {
          cardStyle = 'border-primary bg-primary-container text-text-primary';
          markerStyle = 'bg-primary text-on-primary border-primary';
        }

        if (showFeedback) {
          if (isCorrect) {
            cardStyle = isSelected
              ? 'border-success bg-success-container text-text-primary'
              : 'border-success bg-success-container text-text-primary opacity-85';
            markerStyle = 'bg-success text-on-success border-success';
          } else if (isSelected && !isCorrect) {
            cardStyle = 'border-error bg-error-container text-text-primary';
            markerStyle = 'bg-error text-on-error border-error';
          }
        }

        return (
          <div
            key={opt.id}
            role="radio"
            aria-checked={isSelected}
            tabIndex={0}
            onClick={() => {
              if (showFeedback) return;
              onChange?.(opt.id);
            }}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                if (!showFeedback) onChange?.(opt.id);
              }
            }}
            className={`flex items-start gap-3.5 p-4 border rounded-card cursor-pointer select-none transition-colors duration-150 min-h-[48px] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${cardStyle}`}
          >
            <div className={`w-7 h-7 flex-shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge transition-colors duration-150 ${markerStyle}`}>
              {letter}
            </div>

            <div className={`font-sans text-[15px] leading-snug flex-1 text-text-primary ${isSelected ? 'font-medium' : 'font-normal'}`}>
              {opt.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};
