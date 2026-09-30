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
  const modeLabel = activeSession.config.mode === 'study' ? 'Modo Prática' : 'Modo Simulado Oficial';

  const minutesSpent = Math.floor(Math.max(0, activeSession.timeSpent || 0) / 60);
  const secondsSpent = Math.max(0, activeSession.timeSpent || 0) % 60;
  const formattedTimeSpent = `${String(minutesSpent).padStart(2, '0')}:${String(secondsSpent).padStart(2, '0')}`;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Simulado em Andamento Identificado</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              className="text-text-secondary hover:text-text-primary text-xl leading-none"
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
          <div className="bg-surface-secondary border border-border rounded-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-border rounded-badge text-text-primary">
                  {activeSession.config.certification || 'DP-900'}
                </span>
                <span className="font-sans text-xs font-medium text-text-secondary">
                  {modeLabel}
                </span>
              </div>
              <span className="font-mono text-xs text-text-tertiary tabular-nums">
                Tempo: {formattedTimeSpent}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-xs text-text-secondary">
                <span>Progresso da sessão pausada:</span>
                <strong className="text-text-primary tabular-nums">
                  {answeredCount} / {totalCount} ({percent}%)
                </strong>
              </div>
              <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-primary transition-all duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={onResumeExisting}
              data-testid="overwrite-modal-resume-btn"
              className="w-full py-3 px-4 bg-text-primary text-bg font-sans text-sm font-semibold rounded-card hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4 text-bg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Retomar Sessão Anterior (Recomendado)
            </button>

            <button
              type="button"
              onClick={onConfirmOverwrite}
              data-testid="overwrite-modal-confirm-btn"
              className="w-full py-2.5 px-4 bg-surface hover:bg-surface-secondary border border-border hover:border-border-strong text-incorrect-text font-sans text-xs font-semibold rounded-card transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-incorrect-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Substituir e Iniciar Novo Simulado
            </button>
          </div>

          <div className="flex justify-end pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              data-testid="overwrite-modal-cancel-btn"
              className="px-4 py-2 text-xs font-medium border border-border rounded-card text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
