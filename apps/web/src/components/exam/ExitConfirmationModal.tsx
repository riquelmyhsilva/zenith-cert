import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '../ui/Dialog';

interface ExitConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAndExit: () => void;
  onDiscardAndExit: () => void;
  answeredCount?: number;
  totalQuestions?: number;
}

export const ExitConfirmationModal: React.FC<ExitConfirmationModalProps> = ({
  isOpen,
  onClose,
  onSaveAndExit,
  onDiscardAndExit,
  answeredCount,
  totalQuestions,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Encerrar Sessão de Exame</DialogTitle>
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
            Deseja interromper sua sessão atual? Escolha como deseja prosseguir com seu progresso:
          </p>

          {answeredCount !== undefined && totalQuestions !== undefined && (
            <div className="flex items-center justify-between p-3 bg-surface-secondary border border-border rounded-card font-mono text-xs text-text-secondary">
              <span>Questões respondidas:</span>
              <strong className="text-text-primary tabular-nums">
                {answeredCount} de {totalQuestions}
              </strong>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            {/* Opção 1: Salvar e Sair */}
            <button
              type="button"
              onClick={onSaveAndExit}
              className="w-full text-left p-3.5 bg-surface hover:bg-surface-secondary border border-border hover:border-border-strong rounded-card transition-colors flex flex-col gap-1 group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-sans text-sm font-semibold text-text-primary flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-text-primary"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  Salvar progresso e sair
                </span>
                <span className="font-mono text-xs text-text-tertiary group-hover:text-text-primary transition-colors">
                  →
                </span>
              </div>
              <span className="font-sans text-xs text-text-secondary pl-6">
                Seu progresso atual e respostas serão mantidos para quando você retomar o simulado.
              </span>
            </button>

            {/* Opção 2: Descartar e Sair */}
            <button
              type="button"
              onClick={onDiscardAndExit}
              className="w-full text-left p-3.5 bg-surface hover:bg-surface-secondary border border-border hover:border-border-strong rounded-card transition-colors flex flex-col gap-1 group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-sans text-sm font-semibold text-incorrect-text flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-incorrect-text"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Descartar alterações e sair
                </span>
                <span className="font-mono text-xs text-incorrect-text transition-colors">
                  →
                </span>
              </div>
              <span className="font-sans text-xs text-text-secondary pl-6">
                O progresso desta tentativa será cancelado e a sessão não será salva.
              </span>
            </button>
          </div>

          <div className="flex justify-end pt-3 mt-1 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-border rounded-card text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
            >
              Cancelar e permanecer no exame
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
