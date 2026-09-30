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
  const displayTitle = (examTitle || examDef?.title || certification).toUpperCase();

  let timerColorClass = 'text-text-primary';
  if (isTimed) {
    if (timeRemainingSeconds <= 60) {
      timerColorClass = 'text-incorrect-text font-bold animate-pulse';
    } else if (timeRemainingSeconds <= 300) {
      timerColorClass = 'text-review-text font-semibold';
    }
  }

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-border">
      <div className="relative h-[52px] flex items-center justify-between px-4 md:px-6">
        {/* Left: Exam code & label */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-semibold text-text-primary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
            {certification}
          </span>
          <span
            data-testid="exam-header-title"
            className="hidden md:inline font-mono text-xs font-medium tracking-wider text-text-tertiary"
          >
            {displayTitle}
          </span>
        </div>

        {/* Center: Mode Indicator */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <span className="font-mono text-xs font-semibold tracking-wider text-text-secondary px-2.5 py-0.5 border border-border rounded-badge pointer-events-auto">
            {mode === 'study' ? 'MODO PRÁTICA' : 'MODO SIMULADO'}
          </span>
        </div>

        {/* Right: Timer, Counter, Grid & Exit */}
        <div className="flex items-center gap-3 md:gap-4">
          <div
            role="timer"
            aria-live="polite"
            aria-atomic="true"
            className="flex items-center gap-1.5 font-mono text-xs text-text-secondary tabular-nums"
          >
            <span className="text-text-tertiary hidden sm:inline">TEMPO:</span>
            <span className={`font-semibold ${timerColorClass}`}>{formattedTime}</span>
          </div>

          <div
            aria-label={`Questão atual: ${currentQuestionIndex + 1} de ${totalQuestions}`}
            className="font-mono text-xs text-text-secondary tabular-nums"
          >
            Questão {currentQuestionIndex + 1} de {totalQuestions}
          </div>

          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-xs text-text-secondary border border-border rounded-badge hover:bg-surface-secondary hover:text-text-primary transition-colors"
            title="Abrir grade de questões"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span className="hidden sm:inline">Grade</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Sair do exame"
            data-testid="exam-exit-button"
            className="p-1 text-text-tertiary hover:text-text-primary rounded-badge transition-colors"
            title="Sair do exame"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div
        role="progressbar"
        aria-valuenow={Math.round(progressPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso da avaliação"
        className="h-[3px] bg-border w-full overflow-hidden"
      >
        <div
          className="h-full bg-text-primary transition-all duration-150"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </header>
  );
};
