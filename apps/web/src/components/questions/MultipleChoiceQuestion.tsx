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
      {/* Mandatory Instruction in Plex Mono caps */}
      <div className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary px-3 py-1.5 bg-surface-secondary border border-border rounded-badge self-start">
        SELECIONE {maxSelect} RESPOSTAS ({selectedSet.size}/{maxSelect} SELECIONADAS)
      </div>

      <div className="flex flex-col gap-3" role="group" aria-label="Opções de múltipla escolha">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = selectedSet.has(opt.id);
          const isCorrect = correctSet.has(opt.id);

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
    </div>
  );
};
