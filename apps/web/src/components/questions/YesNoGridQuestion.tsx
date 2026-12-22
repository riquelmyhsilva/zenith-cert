import React from 'react';
import type { YesNoGridQuestion as YesNoGridType } from '@zenith-cert/shared';

interface YesNoGridProps {
  question: YesNoGridType;
  value?: Record<string, 'Yes' | 'No'>;
  onChange?: (val: Record<string, 'Yes' | 'No'>) => void;
  showFeedback?: boolean;
}

export const YesNoGridQuestion: React.FC<YesNoGridProps> = ({
  question,
  value = {},
  onChange,
  showFeedback = false,
}) => {
  const handleChoice = (stmtId: string, choice: 'Yes' | 'No') => {
    if (showFeedback) return;
    onChange?.({
      ...value,
      [stmtId]: choice,
    });
  };

  return (
    <div className="border border-outline rounded-card overflow-hidden bg-surface">
      {/* Table Header */}
      <div className="grid grid-cols-[1fr_140px] items-center bg-surface-subtle border-b border-outline px-4 py-2.5">
        <span className="font-sans text-xs font-semibold text-text-secondary">
          Afirmação
        </span>
        <span className="font-sans text-xs font-semibold text-text-secondary text-center">
          Julgamento
        </span>
      </div>

      {/* Rows */}
      {question.statements.map((stmt) => {
        const userChoice = value[stmt.id];
        const correctChoice = question.correctAnswers?.[stmt.id];

        const getBtnClass = (btnChoice: 'Yes' | 'No') => {
          const isChosen = userChoice === btnChoice;
          const isCorrectChoice = correctChoice === btnChoice;
          if (showFeedback) {
            if (isCorrectChoice) return 'bg-success text-on-success font-semibold';
            if (isChosen && !isCorrectChoice) return 'bg-error text-on-error font-semibold';
            return 'bg-surface text-text-secondary';
          }
          if (isChosen) {
            return 'bg-primary text-on-primary font-semibold';
          }
          return 'bg-surface text-text-secondary hover:bg-surface-subtle hover:text-text-primary';
        };

        return (
          <div
            key={stmt.id}
            className="grid grid-cols-[1fr_140px] items-center px-4 py-3 border-b border-outline last:border-b-0 bg-surface gap-4"
          >
            <div className="font-sans text-sm text-text-primary leading-relaxed">
              {stmt.text}
            </div>

            {/* Segmented 2-sided Control */}
            <div className="grid grid-cols-2 bg-surface border border-outline-strong rounded-card overflow-hidden min-h-[40px] divide-x divide-outline-strong">
              <button
                type="button"
                disabled={showFeedback}
                onClick={() => handleChoice(stmt.id, 'Yes')}
                className={`min-h-[40px] font-sans text-xs font-medium flex items-center justify-center transition-colors select-none cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${getBtnClass('Yes')}`}
              >
                Sim
              </button>

              <button
                type="button"
                disabled={showFeedback}
                onClick={() => handleChoice(stmt.id, 'No')}
                className={`min-h-[40px] font-sans text-xs font-medium flex items-center justify-center transition-colors select-none cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${getBtnClass('No')}`}
              >
                Não
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
