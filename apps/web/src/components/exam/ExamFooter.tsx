import React from 'react';

interface ExamFooterProps {
  isFlagged: boolean;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isStudyMode: boolean;
  isChecked?: boolean;
  isSubmitting?: boolean;
  onToggleFlag: () => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onCheckAnswer?: () => void;
}

export const ExamFooter: React.FC<ExamFooterProps> = ({
  isFlagged,
  isFirstQuestion,
  isLastQuestion,
  isStudyMode,
  isChecked = false,
  isSubmitting = false,
  onToggleFlag,
  onPrev,
  onNext,
  onFinish,
  onCheckAnswer,
}) => {
  return (
    <footer className="h-16 bg-surface border-t border-outline fixed bottom-0 left-0 right-0 z-30">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        {/* Left: Marcar para revisão */}
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onToggleFlag}
          aria-pressed={isFlagged}
          className={`inline-flex items-center gap-2 px-3 py-1.5 font-sans text-xs sm:text-sm font-medium border rounded-card transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
            isFlagged
              ? 'text-warning-text border-warning bg-warning-container'
              : 'text-text-secondary bg-surface border-outline hover:bg-surface-subtle hover:text-text-primary'
          }`}
        >
          <svg
            className={`w-3.5 h-3.5 ${isFlagged ? 'fill-warning-text stroke-warning-text' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
            <line x1="4" y1="22" x2="4" y2="15" />
          </svg>
          <span className="hidden sm:inline">Marcar para revisão</span>
          <span className="sm:hidden">Revisar</span>
        </button>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isStudyMode && onCheckAnswer && !isChecked && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCheckAnswer}
              className="px-3 py-2 font-sans text-xs sm:text-sm font-medium bg-surface text-text-primary border border-outline-strong rounded-card hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Verificar resposta
            </button>
          )}

          <button
            type="button"
            disabled={isFirstQuestion || isSubmitting}
            onClick={onPrev}
            className="px-3.5 py-2 font-sans text-xs sm:text-sm font-medium bg-surface text-text-primary border border-outline-strong rounded-card hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
          >
            Anterior
          </button>

          {isLastQuestion ? (
            <button
              type="button"
              data-testid="finish-exam-btn"
              disabled={isSubmitting}
              onClick={onFinish}
              className="inline-flex items-center gap-2 px-4 py-2 font-sans text-xs sm:text-sm font-semibold bg-primary text-on-primary rounded-card hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              {isSubmitting && (
                <svg className="animate-spin h-3.5 w-3.5 text-on-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              )}
              <span>{isSubmitting ? 'Finalizando...' : 'Finalizar simulado'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onNext}
              className="px-4 py-2 font-sans text-xs sm:text-sm font-semibold bg-primary text-on-primary rounded-card hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Próxima
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
