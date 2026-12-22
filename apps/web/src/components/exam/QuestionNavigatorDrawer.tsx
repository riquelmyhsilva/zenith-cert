import React, { useEffect } from 'react';
import type { UserAnswersMap } from '@zenith-cert/shared';

interface QuestionNavigatorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  totalQuestions: number;
  currentIndex: number;
  userAnswers: UserAnswersMap;
  flaggedQuestions: Set<number>;
  onSelectQuestion: (index: number) => void;
  onFinish?: () => void;
}

export const QuestionNavigatorDrawer: React.FC<QuestionNavigatorDrawerProps> = ({
  isOpen,
  onClose,
  totalQuestions,
  currentIndex,
  userAnswers,
  flaggedQuestions,
  onSelectQuestion,
  onFinish,
}) => {
  const answeredCount = Object.keys(userAnswers).length;
  const flaggedCount = flaggedQuestions.size;

  // Close drawer with Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 z-50 transition-opacity ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 bottom-0 right-0 w-full max-w-[360px] bg-surface border-l border-outline z-50 p-6 flex flex-col shadow-none transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Grade de Questões"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-outline">
          <h3 className="font-display text-base font-semibold text-text-primary">Grade de Questões</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary hover:bg-surface-subtle rounded-badge text-xl px-1.5 py-0.5 leading-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            aria-label="Fechar grade"
          >
            ×
          </button>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-4 font-sans text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border border-outline rounded-badge bg-surface inline-block shrink-0" />
            <span>Não respondida</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border border-outline-strong bg-outline/60 rounded-badge inline-block shrink-0" />
            <span>Respondida</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border border-warning bg-warning-container rounded-badge inline-block shrink-0" />
            <span>Marcada p/ revisão</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 border-[1.5px] border-primary bg-primary-container rounded-badge inline-block shrink-0" />
            <span>Atual</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex justify-between items-center font-sans text-xs text-text-secondary px-3 py-2 bg-surface-subtle border border-outline rounded-card mb-4 tabular-nums">
          <span>
            Respondidas: <strong className="font-mono text-text-primary">{answeredCount}</strong> / {totalQuestions}
          </span>
          <span>
            Revisão: <strong className="font-mono text-warning-text">{flaggedCount}</strong>
          </span>
        </div>

        {/* Grid of Numbered Squares */}
        <div className="overflow-y-auto flex-1 -mx-2 px-2 py-2">
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: totalQuestions }, (_, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = userAnswers[idx] !== undefined;
              const isFlagged = flaggedQuestions.has(idx);

              let squareStyle = 'bg-surface text-text-secondary border border-outline hover:bg-surface-subtle hover:border-outline-strong';
              if (isAnswered) {
                squareStyle = 'bg-outline/60 text-text-primary border border-outline-strong hover:bg-outline/80';
              }
              if (isFlagged) {
                squareStyle = 'bg-warning-container text-warning-text border border-warning';
              }
              if (isCurrent) {
                squareStyle = 'bg-primary-container text-primary-text border-[1.5px] border-primary';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`aspect-square relative flex items-center justify-center font-mono text-xs font-semibold tabular-nums rounded-badge transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${squareStyle}`}
                >
                  {idx + 1}
                  {isFlagged && isCurrent && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fixed Drawer Footer */}
        {onFinish && (
          <div className="pt-4 mt-4 border-t border-outline">
            <button
              type="button"
              onClick={() => {
                onClose();
                onFinish();
              }}
              data-testid="drawer-finish-exam-btn"
              className="w-full py-2.5 px-4 rounded-card bg-cta-neutral-bg text-cta-neutral-text font-sans text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Finalizar simulado
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
