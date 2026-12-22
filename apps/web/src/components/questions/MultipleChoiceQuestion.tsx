import React from 'react';
import type { MultipleChoiceQuestion as MultipleChoiceType } from '@zenith-cert/shared';

interface MultipleChoiceProps {
  question: MultipleChoiceType;
  value?: string[];
  onChange?: (val: string[]) => void;
  showFeedback?: boolean;
}

export const MultipleChoiceQuestion: React.FC<MultipleChoiceProps> = ({
  question,
  value = [],
  onChange,
  showFeedback = false,
}) => {
  const selectedSet = new Set(value);
  const correctSet = new Set(question.correctAnswers || []);
  const maxSelect = question.correctAnswers?.length || 2;

  const handleToggle = (optId: string) => {
    if (showFeedback) return;

    const next = new Set(selectedSet);
    if (next.has(optId)) {
      next.delete(optId);
    } else {
      if (next.size >= maxSelect) {
        const first = next.values().next().value;
        if (first !== undefined) next.delete(first);
      }
      next.add(optId);
    }
    onChange?.(Array.from(next));
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Selection count instruction */}
      <div className="font-sans text-xs font-medium text-text-secondary px-3 py-1.5 bg-surface-subtle border border-outline rounded-badge self-start tabular-nums">
        Selecione {maxSelect} respostas ({selectedSet.size}/{maxSelect} selecionadas)
      </div>

      <div className="flex flex-col gap-3" role="group" aria-label="Opções de múltipla escolha">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = selectedSet.has(opt.id);
          const isCorrect = correctSet.has(opt.id);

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
              role="checkbox"
              aria-checked={isSelected}
              tabIndex={0}
              onClick={() => handleToggle(opt.id)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  handleToggle(opt.id);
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
    </div>
  );
};
