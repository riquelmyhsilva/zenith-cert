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

        // Feedback semantic states
        let cardStyle = 'border-border bg-transparent text-text-primary hover:bg-surface-secondary hover:border-border-strong';
        let markerStyle = 'border-border-strong bg-surface text-text-primary';

        if (isSelected) {
          cardStyle = 'bg-text-primary text-bg border-text-primary';
          markerStyle = 'bg-bg text-text-primary border-bg';
        }

        if (showFeedback) {
          if (isCorrect) {
            if (isSelected) {
              cardStyle = 'border-correct-text bg-correct-tint text-text-primary';
              markerStyle = 'bg-correct-text text-white border-correct-text';
            } else {
              cardStyle = 'border-correct-text bg-correct-tint text-text-primary opacity-60';
              markerStyle = 'bg-correct-text text-white border-correct-text';
            }
          } else if (isSelected && !isCorrect) {
            cardStyle = 'border-incorrect-text bg-incorrect-tint text-text-primary';
            markerStyle = 'bg-incorrect-text text-white border-incorrect-text';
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
            className={`flex items-start gap-4 p-4 border rounded-card cursor-pointer select-none transition-colors duration-150 min-h-[48px] ${cardStyle}`}
          >
            <div className={`w-7 h-7 flex-shrink-0 flex items-center justify-center font-mono text-sm font-semibold border rounded-badge transition-colors duration-150 ${markerStyle}`}>
              {letter}
            </div>

            <div className={`font-sans text-base leading-snug flex-1 ${isSelected ? 'font-medium' : 'font-normal'}`}>
              {opt.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};
