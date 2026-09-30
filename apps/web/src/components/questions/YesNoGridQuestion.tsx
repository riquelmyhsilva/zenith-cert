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
    <div className="border border-border rounded-card overflow-hidden">
      {/* Table Header */}
      <div className="grid grid-cols-[1fr_140px] items-center bg-surface-secondary border-b border-border px-4 py-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Afirmação
        </span>
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary text-center">
          Julgamento
        </span>
      </div>

      {/* Rows with Zebra Striping */}
      {question.statements.map((stmt, idx) => {
        const userChoice = value[stmt.id];
        const correctChoice = question.correctAnswers?.[stmt.id];
        const isRowEven = idx % 2 === 0;

        return (
          <div
            key={stmt.id}
            className={`grid grid-cols-[1fr_140px] items-center px-4 py-3 border-b border-border last:border-b-0 ${
              isRowEven ? 'bg-surface' : 'bg-surface-secondary'
            }`}
          >
            <div className="font-sans text-sm text-text-primary pr-4 leading-relaxed">
              {stmt.text}
            </div>

            {/* Segmented Rectangular 2-sided Control */}
            <div className="grid grid-cols-2 bg-surface border border-border rounded-card overflow-hidden min-h-[44px]">
              <button
                type="button"
                disabled={showFeedback}
                onClick={() => handleChoice(stmt.id, 'Yes')}
                className={`min-h-[44px] font-sans text-xs font-medium flex items-center justify-center transition-colors select-none ${
                  userChoice === 'Yes'
                    ? 'bg-text-primary text-bg font-semibold'
                    : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                } ${
                  showFeedback && correctChoice === 'Yes'
                    ? '!bg-correct-text !text-white'
                    : showFeedback && userChoice === 'Yes' && correctChoice !== 'Yes'
                    ? '!bg-incorrect-text !text-white'
                    : ''
                }`}
              >
                Sim
              </button>

              <button
                type="button"
                disabled={showFeedback}
                onClick={() => handleChoice(stmt.id, 'No')}
                className={`min-h-[44px] font-sans text-xs font-medium flex items-center justify-center transition-colors select-none ${
                  userChoice === 'No'
                    ? 'bg-text-primary text-bg font-semibold'
                    : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                } ${
                  showFeedback && correctChoice === 'No'
                    ? '!bg-correct-text !text-white'
                    : showFeedback && userChoice === 'No' && correctChoice !== 'No'
                    ? '!bg-incorrect-text !text-white'
                    : ''
                }`}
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
