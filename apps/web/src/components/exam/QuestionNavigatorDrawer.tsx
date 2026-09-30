import React from 'react';
import type { UserAnswersMap } from '@zenith-cert/shared';

interface QuestionNavigatorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  totalQuestions: number;
  currentIndex: number;
  userAnswers: UserAnswersMap;
  flaggedQuestions: Set<number>;
  onSelectQuestion: (index: number) => void;
}

export const QuestionNavigatorDrawer: React.FC<QuestionNavigatorDrawerProps> = ({
  isOpen,
  onClose,
  totalQuestions,
  currentIndex,
  userAnswers,
  flaggedQuestions,
  onSelectQuestion,
}) => {
  const answeredCount = Object.keys(userAnswers).length;
  const flaggedCount = flaggedQuestions.size;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 z-50 transition-opacity ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 bottom-0 right-0 w-[320px] sm:w-[350px] bg-surface border-l border-border z-50 p-6 flex flex-col shadow-elevated transition-transform duration-180 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Grade de Questões"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
          <h3 className="font-sans text-base font-semibold text-text-primary">Grade de Questões</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary text-xl p-1 leading-none"
            aria-label="Fechar grade"
          >
            ×
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2 mb-4 font-sans text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border border-border-strong rounded-badge bg-transparent inline-block" />
            <span>Não respondida</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 bg-text-primary rounded-badge inline-block" />
            <span>Respondida</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border border-border-strong rounded-badge bg-transparent relative inline-block">
              <span className="w-1.5 h-1.5 rounded-full bg-review-text absolute top-0.5 right-0.5" />
            </span>
            <span>Marcada p/ revisão</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex justify-between items-center font-mono text-xs text-text-secondary p-2 bg-surface-secondary rounded-badge mb-4">
          <span>
            Respondidas: <strong className="text-text-primary">{answeredCount}</strong> / {totalQuestions}
          </span>
          <span>
            Marcadas: <strong className="text-text-primary">{flaggedCount}</strong>
          </span>
        </div>

        {/* Grid of Numbered Squares */}
        <div className="overflow-y-auto flex-1 -mx-2 px-2 py-2">
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: totalQuestions }, (_, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = userAnswers[idx] !== undefined;
              const isFlagged = flaggedQuestions.has(idx);

              let squareStyle = 'bg-transparent text-text-primary border-border hover:bg-surface-secondary hover:border-border-strong';
              if (isAnswered) {
                squareStyle = 'bg-text-primary text-bg border-text-primary';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  className={`aspect-square relative flex items-center justify-center font-mono text-xs font-semibold border rounded-badge transition-colors ${squareStyle} ${
                    isCurrent ? 'outline outline-2 outline-text-primary outline-offset-1 z-10' : ''
                  }`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-review-text" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
};
