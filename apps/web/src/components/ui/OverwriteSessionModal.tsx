import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from './Dialog';
import type { ActiveExamSession } from '../../lib/sessionStorage';

interface OverwriteSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmOverwrite: () => void;
  onResumeExisting: () => void;
  activeSession: ActiveExamSession | null;
}

export const OverwriteSessionModal: React.FC<OverwriteSessionModalProps> = ({
  isOpen,
  onClose,
  onConfirmOverwrite,
  onResumeExisting,
  activeSession,
}) => {
  if (!activeSession) return null;

  const answeredCount = Object.keys(activeSession.userAnswers || {}).length;
  const totalCount = activeSession.questions.length;
  const percent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
  const modeLabel = activeSession.config.mode === 'study' ? 'Modo treino' : 'Modo simulado real';

  const minutesSpent = Math.floor(Math.max(0, activeSession.timeSpent || 0) / 60);
  const secondsSpent = Math.max(0, activeSession.timeSpent || 0) % 60;
  const formattedTimeSpent = `${String(minutesSpent).padStart(2, '0')}:${String(secondsSpent).padStart(2, '0')}`;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Simulado em andamento identificado</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              className="text-text-secondary hover:text-text-primary text-xl leading-none px-1 cursor-pointer"
              aria-label="Fechar modal"
            >
              ×
            </button>
          </DialogClose>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <p className="font-sans text-sm text-text-secondary leading-relaxed">
            Você já possui uma sessão ativa deste exame pausada. Iniciar uma nova tentativa irá <strong className="text-text-primary">descartar permanentemente</strong> o progresso anterior.
          </p>

          {/* Active Session Info Box */}
          <div className="bg-surface-subtle border border-outline rounded-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-outline rounded-badge text-text-primary">
                  {activeSession.config.certification || 'DP-900'}
                </span>
                <span className="font-sans text-xs font-medium text-text-secondary">
                  {modeLabel}
                </span>
              </div>
              <span className="font-mono text-xs text-text-secondary tabular-nums">
                Tempo: {formattedTimeSpent}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between font-sans text-xs text-text-secondary">
                <span>Progresso da sessão pausada</span>
                <strong className="font-mono text-text-primary tabular-nums">
                  {answeredCount} / {totalCount} ({percent}%)
                </strong>
              </div>
              <div className="h-1 w-full bg-outline rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-text transition-[width] duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={onResumeExisting}
              data-testid="overwrite-modal-resume-btn"
              className="w-full py-2.5 px-4 bg-primary text-on-primary font-sans text-sm font-semibold rounded-card hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Retomar sessão anterior (recomendado)</span>
            </button>

            <button
              type="button"
              onClick={onConfirmOverwrite}
              data-testid="overwrite-modal-confirm-btn"
              className="w-full py-2.5 px-4 bg-surface hover:bg-error-container border border-outline-strong text-error font-sans text-xs font-semibold rounded-card transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Substituir e iniciar novo simulado</span>
            </button>
          </div>

          <div className="flex justify-end pt-3 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              data-testid="overwrite-modal-cancel-btn"
              className="px-4 py-2 font-sans text-xs font-medium bg-surface border border-outline-strong rounded-card text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
