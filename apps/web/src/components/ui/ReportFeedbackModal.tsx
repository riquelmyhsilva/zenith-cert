import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './Dialog';
import { submitQuestionFeedback } from '../../lib/feedbackService';
import {
  FEEDBACK_CATEGORIES,
  type FeedbackCategory,
} from '@zenith-cert/shared';

export interface ReportFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  questionId: string;
  onSuccess?: () => void;
}

export const ReportFeedbackModal: React.FC<ReportFeedbackModalProps> = ({
  isOpen,
  onClose,
  questionId,
  onSuccess,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<FeedbackCategory>('formatting');
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const resetForm = () => {
    setSelectedCategory('formatting');
    setDescription('');
    setErrorMessage(null);
    setIsSuccess(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionId || isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await submitQuestionFeedback({
        questionId,
        category: selectedCategory,
        description,
      });

      setIsSuccess(true);
      onSuccess?.();

      setTimeout(() => {
        handleClose();
      }, 1400);
    } catch (err: any) {
      console.error('[ReportFeedbackModal] Falha ao enviar relato:', err);
      setErrorMessage(
        err?.message || 'Ocorreu um erro ao enviar o relato. Tente novamente mais tarde.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md w-full p-0 overflow-hidden bg-surface border-border shadow-elevated">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-border mb-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-text-secondary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" stroke="currentColor" strokeWidth="2" />
            </svg>
            <DialogTitle className="text-base font-semibold font-sans text-text-primary">
              Relatar Erro na Questão
            </DialogTitle>
          </div>
          <button
            type="button"
            onClick={handleClose}
            data-testid="close-feedback-modal-btn"
            className="text-text-tertiary hover:text-text-primary p-1 rounded transition-colors"
            aria-label="Fechar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </DialogHeader>

        {isSuccess ? (
          <div className="p-8 flex flex-col items-center justify-center text-center gap-3" data-testid="feedback-success-message">
            <div className="w-10 h-10 rounded-full bg-correct-tint border border-correct-text flex items-center justify-center text-correct-text">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <h4 className="font-sans text-sm font-semibold text-text-primary">
                Relato enviado com sucesso!
              </h4>
              <p className="font-sans text-xs text-text-secondary">
                Obrigado por ajudar a aprimorar a qualidade das questões.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
            {errorMessage && (
              <div className="p-3 bg-incorrect-tint border border-incorrect-text text-incorrect-text rounded-card font-sans text-xs" data-testid="feedback-error-banner">
                {errorMessage}
              </div>
            )}

            {/* Category Selector */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Tipo de problema encontrado
              </label>
              <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Tipo de problema">
                {FEEDBACK_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <label
                      key={cat.id}
                      data-testid={`feedback-category-option-${cat.id}`}
                      className={`flex items-start gap-3 p-2.5 rounded-card border cursor-pointer transition-colors select-none ${
                        isSelected
                          ? 'border-text-primary/70 bg-surface-secondary/60'
                          : 'border-border bg-surface hover:bg-surface-secondary/30'
                      }`}
                    >
                      <input
                        type="radio"
                        name="feedback-category"
                        value={cat.id}
                        checked={isSelected}
                        onChange={() => setSelectedCategory(cat.id)}
                        className="mt-0.5 w-4 h-4 accent-text-primary cursor-pointer shrink-0"
                      />
                      <div className="flex flex-col">
                        <span className="font-sans text-xs font-semibold text-text-primary">
                          {cat.label}
                        </span>
                        <span className="font-sans text-[11px] text-text-tertiary leading-tight">
                          {cat.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Optional Description */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="feedback-description"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Descrição adicional (opcional)
                </label>
                <span className="font-mono text-[10px] text-text-tertiary">
                  {description.length}/2000
                </span>
              </div>
              <textarea
                id="feedback-description"
                data-testid="feedback-description-textarea"
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhe o erro observado para agilizar a correção (ex: 'A alternativa C é a correta pela documentação')..."
                className="w-full p-2.5 bg-surface border border-border rounded-badge font-sans text-xs text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary resize-y"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                data-testid="cancel-feedback-btn"
                className="px-3 py-1.5 font-sans text-xs text-text-secondary hover:text-text-primary hover:bg-surface-secondary rounded-card transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !questionId}
                data-testid="submit-feedback-btn"
                className="px-4 py-1.5 bg-text-primary text-bg font-sans text-xs font-semibold rounded-card hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <span className="animate-spin text-xs">⠋</span>
                    <span>Enviando...</span>
                  </>
                ) : (
                  <span>Enviar Relato</span>
                )}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
