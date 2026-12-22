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
          <DialogTitle>Encerrar sessão de exame</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              className="text-text-secondary hover:text-text-primary text-xl leading-none px-1 cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-badge"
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
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-surface-subtle border border-outline rounded-card font-sans text-xs text-text-secondary">
              <span>Questões respondidas</span>
              <strong className="font-mono text-text-primary tabular-nums">
                {answeredCount} de {totalQuestions}
              </strong>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            {/* Opção 1: Salvar e Sair (único CTA primário) */}
            <button
              type="button"
              onClick={onSaveAndExit}
              className="w-full text-left px-4 py-3 bg-primary text-on-primary hover:bg-primary-hover rounded-card transition-colors flex flex-col gap-1 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              <span className="font-sans text-sm font-semibold">
                Salvar progresso e sair
              </span>
              <span className="font-sans text-xs text-on-primary/85">
                Seu progresso e respostas serão mantidos para retomar depois.
              </span>
            </button>

            {/* Opção 2: Descartar e Sair (secundário com destaque de erro) */}
            <button
              type="button"
              onClick={onDiscardAndExit}
              className="w-full text-left px-4 py-3 bg-surface hover:bg-error-container border border-outline-strong rounded-card transition-colors flex flex-col gap-1 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              <span className="font-sans text-sm font-semibold text-error">
                Descartar alterações e sair
              </span>
              <span className="font-sans text-xs text-text-secondary">
                O progresso desta tentativa será cancelado e não será salvo.
              </span>
            </button>
          </div>

          <div className="flex justify-end pt-3 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-sans text-xs font-medium bg-surface border border-outline-strong rounded-card text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Cancelar e permanecer no exame
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
