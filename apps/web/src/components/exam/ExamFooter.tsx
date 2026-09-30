import React from 'react';

interface ExamFooterProps {
  isFlagged: boolean;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isStudyMode: boolean;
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
  isSubmitting = false,
  onToggleFlag,
  onPrev,
  onNext,
  onFinish,
  onCheckAnswer,
}) => {
  return (
    <footer className="h-16 bg-surface border-t border-border fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between px-4 md:px-6">
      {/* Left: Marcar para revisão */}
      <button
        type="button"
        disabled={isSubmitting}
        onClick={onToggleFlag}
        aria-pressed={isFlagged}
        className={`inline-flex items-center gap-2 px-3 py-1.5 font-sans text-xs sm:text-sm font-medium border rounded-card transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
          isFlagged
            ? 'text-review-text border-review-text bg-review-tint'
            : 'text-text-secondary border-border hover:bg-surface-secondary hover:text-text-primary'
        }`}
      >
        <svg
          className={`w-3.5 h-3.5 ${isFlagged ? 'fill-review-text stroke-review-text' : 'stroke-currentColor'}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
        <span>Marcar para revisão</span>
      </button>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {isStudyMode && onCheckAnswer && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCheckAnswer}
            className="px-3 py-2 text-xs sm:text-sm font-medium bg-surface text-text-primary border border-border rounded-card hover:bg-surface-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Verificar resposta
          </button>
        )}

        <button
          type="button"
          disabled={isFirstQuestion || isSubmitting}
          onClick={onPrev}
          className="px-3.5 py-2 text-xs sm:text-sm font-medium bg-surface text-text-primary border border-border rounded-card hover:bg-surface-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Anterior
        </button>

        {isLastQuestion ? (
          <button
            type="button"
            data-testid="finish-exam-btn"
            disabled={isSubmitting}
            onClick={onFinish}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-text-primary text-bg border border-text-primary rounded-card hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSubmitting && (
              <svg className="animate-spin h-3.5 w-3.5 text-bg" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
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
            className="px-4 py-2 text-xs sm:text-sm font-medium bg-text-primary text-bg border border-text-primary rounded-card hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          >
            Próxima
          </button>
        )}
      </div>
    </footer>
  );
};
