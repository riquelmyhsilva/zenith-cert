import React from 'react';
import { getExamDefinition } from '@zenith-cert/shared';

interface ExamHeaderProps {
  certification: string;
  examTitle?: string;
  mode: 'official' | 'study' | 'full';
  timeRemainingSeconds?: number;
  timeSpentSeconds?: number;
  currentQuestionIndex: number;
  totalQuestions: number;
  progressPercent?: number;
  onOpenDrawer: () => void;
  onExit: () => void;
}

export const ExamHeader: React.FC<ExamHeaderProps> = ({
  certification,
  examTitle,
  mode,
  timeRemainingSeconds,
  timeSpentSeconds = 0,
  currentQuestionIndex,
  totalQuestions,
  progressPercent = 0,
  onOpenDrawer,
  onExit,
}) => {
  const isTimed = mode === 'official' && timeRemainingSeconds !== undefined;
  const secondsToDisplay = isTimed ? timeRemainingSeconds : timeSpentSeconds;
  const minutes = Math.floor(Math.max(0, secondsToDisplay) / 60);
  const seconds = Math.max(0, secondsToDisplay) % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const examDef = getExamDefinition(certification);
  const displayTitle = examTitle || examDef?.title || certification;
  const modeLabel = mode === 'study' ? 'Modo treino' : 'Modo real';

  let timerColorClass = 'text-text-primary';
  if (isTimed) {
    if (timeRemainingSeconds <= 60) {
      timerColorClass = 'text-error font-bold animate-pulse';
    } else if (timeRemainingSeconds <= 300) {
      timerColorClass = 'text-warning-text font-semibold';
    }
  }

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline">
      <div className="max-w-7xl mx-auto h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
        {/* Left: Pure Wordmark + Exam Code & Mode */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <span
            className="font-display text-[18px] sm:text-[19px] leading-none tracking-[-0.025em] whitespace-nowrap select-none"
            data-testid="exam-brand-wordmark"
          >
            <span className="font-bold text-text-primary">Zenith</span>{' '}
            <span className="font-normal text-text-secondary">Cert</span>
          </span>

          <span className="hidden sm:inline-block h-4 w-px bg-outline shrink-0" aria-hidden="true" />

          <div className="hidden sm:flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold text-text-primary bg-surface border border-outline px-2 py-0.5 rounded-badge shrink-0">
              {certification}
            </span>
            <span
              data-testid="exam-header-title"
              className="hidden lg:inline font-sans text-xs text-text-secondary truncate max-w-[190px]"
              title={displayTitle}
            >
              {displayTitle}
            </span>
            <span className="font-sans text-[11px] font-medium text-text-secondary px-2 py-0.5 bg-surface border border-outline rounded-badge shrink-0">
              {modeLabel}
            </span>
          </div>
        </div>

        {/* Center: Question Counter + 4px Progress Bar */}
        <div className="hidden md:flex flex-col items-center gap-1.5 flex-1 max-w-[260px] mx-2">
          <div
            aria-label={`Questão atual: ${currentQuestionIndex + 1} de ${totalQuestions}`}
            className="font-sans text-xs font-medium text-text-secondary tabular-nums whitespace-nowrap"
          >
            Questão {currentQuestionIndex + 1} de {totalQuestions}
          </div>
          <div
            role="progressbar"
            aria-valuenow={Math.round(progressPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso da avaliação"
            className="h-1 bg-outline w-full rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-primary-text transition-[width] duration-200 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Right: Questions Drawer Button, Timer, Ghost Exit */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-sans text-xs font-medium bg-surface text-text-primary border border-outline-strong rounded-card hover:bg-surface-subtle transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            title="Abrir grade de questões"
          >
            <svg className="w-3.5 h-3.5 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Questões</span>
          </button>

          <div
            role="timer"
            aria-live="polite"
            aria-atomic="true"
            className="font-mono text-xs sm:text-[13px] tabular-nums px-2 py-1 rounded-badge bg-surface-subtle border border-outline"
            title={isTimed ? 'Tempo restante' : 'Tempo decorrido'}
          >
            <span className={`font-semibold ${timerColorClass}`}>{formattedTime}</span>
          </div>

          <button
            type="button"
            onClick={onExit}
            aria-label="Sair do exame"
            data-testid="exam-exit-button"
            className="px-2.5 py-1.5 font-sans text-xs font-medium text-text-secondary bg-transparent hover:text-text-primary hover:bg-surface-subtle rounded-badge transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            title="Sair do exame"
          >
            Sair
          </button>
        </div>
      </div>

      {/* Mobile compact progress strip */}
      <div className="md:hidden px-4 pb-2.5 flex items-center gap-3">
        <span className="font-sans text-[11px] font-medium text-text-secondary tabular-nums whitespace-nowrap">
          {currentQuestionIndex + 1}/{totalQuestions}
        </span>
        <div className="h-1 bg-outline flex-1 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-text transition-[width] duration-200 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </header>
  );
};
