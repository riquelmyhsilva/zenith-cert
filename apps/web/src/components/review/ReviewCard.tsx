import React, { useState } from 'react';
import {
  evaluateQuestionAnswer,
  type ReviewItem,
  type ReviewItemStatus,
  type UserAnswerValue,
  type Question,
} from '@zenith-cert/shared';
import { SingleChoiceQuestion } from '../questions/SingleChoiceQuestion';
import { MultipleChoiceQuestion } from '../questions/MultipleChoiceQuestion';
import { DropdownQuestion } from '../questions/DropdownQuestion';
import { YesNoGridQuestion } from '../questions/YesNoGridQuestion';
import { DragAndDropQuestion } from '../questions/DragAndDropQuestion';
import { CaseStudyPanel } from '../exam/CaseStudyPanel';
import { AdminReviewToggle } from '../ui/AdminReviewToggle';
import { AdminVerifyToggle } from '../ui/AdminVerifyToggle';
import { AdminEditQuestionButton } from '../ui/AdminEditQuestionButton';
import { ReportFeedbackButton } from '../ui/ReportFeedbackButton';

interface ReviewCardProps {
  item: ReviewItem;
  itemNumber: number;
  isAdmin?: boolean;
  onUnflag: (questionId: string) => Promise<void>;
  onToggleStatus: (questionId: string, newStatus: ReviewItemStatus) => Promise<void>;
  onSubmitAnswer: (questionId: string, answer: UserAnswerValue, isCorrect: boolean) => Promise<void>;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  item,
  itemNumber,
  isAdmin = false,
  onUnflag,
  onToggleStatus,
  onSubmitAnswer,
}) => {
  // Reconstruct full question object
  const question: Question = item.questionSnapshot || ({
    id: item.questionId,
    certification: item.certification,
    topic: item.topic,
    questionText: item.questionText,
    imageUrl: item.imageUrl || (item.questionSnapshot as any)?.imageUrl,
    imageAlt: item.imageAlt || (item.questionSnapshot as any)?.imageAlt,
    questionType: item.questionType,
    explanation: (item.questionSnapshot as any)?.explanation || '',
    options: (item.questionSnapshot as any)?.options || [],

    correctAnswers: (item.questionSnapshot as any)?.correctAnswers,
    slots: (item.questionSnapshot as any)?.slots,
    statements: (item.questionSnapshot as any)?.statements,
    items: (item.questionSnapshot as any)?.items,
    targets: (item.questionSnapshot as any)?.targets,
    correctMapping: (item.questionSnapshot as any)?.correctMapping,
    sourceQuestionNumber: item.sourceQuestionNumber,
  } as Question);

  // Local interactive state for isolated retry
  const [userAnswer, setUserAnswer] = useState<UserAnswerValue | undefined>(item.lastAnswer || undefined);
  const [isChecked, setIsChecked] = useState<boolean>(item.lastIsCorrect !== null && item.lastIsCorrect !== undefined);
  const [isExplanationOpen, setIsExplanationOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUnflagging, setIsUnflagging] = useState<boolean>(false);
  const [, setForceUpdate] = useState(0);

  const typeLabels: Record<string, string> = {
    single_choice: 'MÚLTIPLA ESCOLHA (ÚNICA)',
    multiple_choice: 'MÚLTIPLA ESCOLHA',
    dropdown: 'MENU SUSPENSO',
    yes_no_grid: 'GRADE SIM / NÃO',
    drag_and_drop: 'ARRASTAR E SOLTAR',
  };

  const isPending = item.status === 'pending';
  const isCorrect = isChecked && evaluateQuestionAnswer(question, userAnswer);

  const handleCheckAnswer = async () => {
    if (userAnswer === undefined || userAnswer === null) {
      alert('Selecione ou preencha uma resposta antes de verificar.');
      return;
    }

    setIsSubmitting(true);
    const correct = evaluateQuestionAnswer(question, userAnswer);
    setIsChecked(true);
    setIsExplanationOpen(true);

    try {
      await onSubmitAnswer(item.questionId, userAnswer, correct);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isMountedRef = React.useRef(true);
  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleResetAnswer = () => {
    setUserAnswer(undefined);
    setIsChecked(false);
  };

  const handleUnflag = async () => {
    if (typeof window !== 'undefined' && window.confirm('Deseja desmarcar esta questão e removê-la do Caderno de Revisão?')) {
      setIsUnflagging(true);
      try {
        await onUnflag(item.questionId);
      } finally {
        if (isMountedRef.current) {
          setIsUnflagging(false);
        }
      }
    }
  };

  const handleStatusToggle = async () => {
    const nextStatus: ReviewItemStatus = isPending ? 'resolved' : 'pending';
    await onToggleStatus(item.questionId, nextStatus);
  };

  const formattedDate = item.flaggedAt
    ? new Date(item.flaggedAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Data não informada';

  return (
    <div
      data-testid={`review-card-${item.questionId}`}
      className={`bg-surface border rounded-card p-5 md:p-6 transition-all duration-150 shadow-sm ${
        isPending ? 'border-border' : 'border-correct-text/30 bg-surface'
      }`}
    >
      {/* 1. Header & Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-border">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-xs font-bold text-text-primary px-2 py-0.5 bg-surface-secondary border border-border rounded-badge">
            #{itemNumber}
          </span>

          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
            {typeLabels[question.questionType] || 'QUESTÃO'}
          </span>

          <span className="font-mono text-xs font-semibold uppercase text-text-secondary pl-2.5 border-l border-border">
            {item.topic}
          </span>

          {isAdmin && item.sourceQuestionNumber !== undefined && (
            <span
              data-testid="admin-debug-source-review-item"
              className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-1.5 py-0.5 rounded flex items-center gap-1"
              title="Número da questão na fonte original de extração (Admin Debug)"
            >
              <span className="text-text-tertiary">FONTE:</span>
              <span className="text-text-primary tabular-nums">Q#{item.sourceQuestionNumber}</span>
            </span>
          )}

          {isAdmin && (item.questionId || question.id) && (
            <div className="flex items-center gap-1">
              <AdminReviewToggle
                questionId={item.questionId || question.id || ''}
                certification={item.certification || question.certification || 'DP-900'}
                needsReview={question.needsReview}
                size="sm"
                onToggle={(val) => {
                  question.needsReview = val;
                  if (item.questionSnapshot) {
                    item.questionSnapshot.needsReview = val;
                  }
                }}
              />
              <AdminVerifyToggle
                questionId={item.questionId || question.id || ''}
                certification={item.certification || question.certification || 'DP-900'}
                verifiedByAdmin={question.verifiedByAdmin}
                size="sm"
                onToggle={(val) => {
                  question.verifiedByAdmin = val;
                  if (item.questionSnapshot) {
                    item.questionSnapshot.verifiedByAdmin = val;
                  }
                }}
              />
              <AdminEditQuestionButton
                question={question}
                certification={item.certification || question.certification || 'DP-900'}
                size="sm"
                onSaved={(updated) => {
                  if (!updated.imageUrl) {
                    delete question.imageUrl;
                    delete question.imageAlt;
                    delete item.imageUrl;
                    delete item.imageAlt;
                    if (item.questionSnapshot) {
                      delete item.questionSnapshot.imageUrl;
                      delete item.questionSnapshot.imageAlt;
                    }
                  }
                  Object.assign(question, updated);
                  if (item.questionSnapshot) {
                    Object.assign(item.questionSnapshot, updated);
                  }
                  if (updated.questionText) item.questionText = updated.questionText;
                  if (updated.topic) item.topic = updated.topic;
                  if (updated.imageUrl) item.imageUrl = updated.imageUrl;
                  if (updated.imageAlt) item.imageAlt = updated.imageAlt;
                  setForceUpdate((c) => c + 1);
                }}
              />
            </div>
          )}
        </div>

        {/* Right Status Badge & Actions */}
        <div className="flex items-center gap-2">
          {/* Status Badge */}
          <span
            data-testid={`status-badge-${item.questionId}`}
            className={`font-mono text-[11px] font-bold px-2.5 py-1 rounded-badge tracking-wider uppercase ${
              isPending
                ? 'bg-review-tint text-review-text border border-review-text'
                : 'bg-correct-tint text-correct-text border border-correct-text'
            }`}
          >
            {isPending ? 'Pendente' : 'Concluída / Dominada'}
          </span>

          {/* Quick Status Toggle Button */}
          <button
            type="button"
            onClick={handleStatusToggle}
            data-testid={`toggle-status-btn-${item.questionId}`}
            title={isPending ? 'Marcar como dominada' : 'Reabrir como pendente'}
            className="px-2.5 py-1 font-sans text-xs border border-border rounded-badge text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            {isPending ? 'Concluir' : 'Reabrir'}
          </button>

          {/* Unflag Button */}
          <button
            type="button"
            disabled={isUnflagging}
            onClick={handleUnflag}
            data-testid={`unflag-btn-${item.questionId}`}
            title="Desmarcar questão e remover do caderno de erros"
            className="px-2 py-1 font-sans text-xs border border-border rounded-badge text-text-tertiary hover:text-incorrect-text hover:border-incorrect-text transition-colors cursor-pointer"
          >
            <span className="sr-only">Desmarcar</span>
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Flagged Date & Attempt History Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-text-tertiary mb-4">
        <span>Sinalizada em: <strong className="text-text-secondary">{formattedDate}</strong></span>
        {item.attemptsCount !== undefined && item.attemptsCount > 0 && (
          <span className="tabular-nums">
            Retentativas nesta área:{' '}
            <strong className="text-text-primary">{item.attemptsCount}</strong>
            {item.lastIsCorrect !== null && item.lastIsCorrect !== undefined && (
              <span className={item.lastIsCorrect ? ' text-correct-text font-bold ml-1' : ' text-incorrect-text font-bold ml-1'}>
                ({item.lastIsCorrect ? 'Última: Acerto' : 'Última: Erro'})
              </span>
            )}
          </span>
        )}
      </div>

      {/* Case Study if present */}
      {question.scenarioText && (
        <div className="mb-4">
          <CaseStudyPanel scenarioText={question.scenarioText} stepInfo={question.scenarioStep} />
        </div>
      )}

      {/* Statement Text */}
      <div className="font-sans text-base font-medium leading-relaxed text-text-primary mb-6 whitespace-pre-line">
        {question.questionText}
      </div>

      {/* Optional Statement Image */}
      {question.imageUrl && (
        <div className="my-5 flex justify-center sm:justify-start" data-testid="question-image-container">
          <img
            src={question.imageUrl}
            alt={question.imageAlt || question.questionText.slice(0, 120)}
            data-testid="question-image"
            className="max-w-full h-auto max-h-[480px] object-contain rounded border border-border bg-surface"
          />
        </div>
      )}

      {/* Interactive Question Component (Isolated execution) */}
      <div className="mb-6">
        {question.questionType === 'single_choice' && (
          <SingleChoiceQuestion
            question={question}
            value={userAnswer as string}
            onChange={(val) => setUserAnswer(val)}
            showFeedback={isChecked}
          />
        )}

        {question.questionType === 'multiple_choice' && (
          <MultipleChoiceQuestion
            question={question}
            value={(userAnswer as string[]) || []}
            onChange={(val) => setUserAnswer(val)}
            showFeedback={isChecked}
          />
        )}

        {question.questionType === 'dropdown' && (
          <DropdownQuestion
            question={question}
            value={(userAnswer as Record<string, string>) || {}}
            onChange={(val) => setUserAnswer(val)}
            showFeedback={isChecked}
          />
        )}

        {question.questionType === 'yes_no_grid' && (
          <YesNoGridQuestion
            question={question}
            value={(userAnswer as Record<string, 'Yes' | 'No'>) || {}}
            onChange={(val) => setUserAnswer(val)}
            showFeedback={isChecked}
          />
        )}

        {question.questionType === 'drag_and_drop' && (
          <DragAndDropQuestion
            question={question}
            value={(userAnswer as Record<string, string>) || {}}
            onChange={(val) => setUserAnswer(val)}
            showFeedback={isChecked}
          />
        )}
      </div>

      {/* Action Bar: Check / Reset Answer & Justification Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
        <div className="flex flex-wrap items-center gap-2">
          {/* Check Answer Button */}
          <button
            type="button"
            disabled={isSubmitting || userAnswer === undefined}
            onClick={handleCheckAnswer}
            data-testid={`check-answer-btn-${item.questionId}`}
            className="px-4 py-2 bg-text-primary text-bg font-sans text-xs font-medium rounded-card hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-sm"
          >
            {isSubmitting ? 'Verificando...' : 'Verificar Resposta'}
          </button>

          {/* Reset button if answered */}
          {userAnswer !== undefined && (
            <button
              type="button"
              onClick={handleResetAnswer}
              data-testid={`reset-answer-btn-${item.questionId}`}
              className="px-3 py-2 bg-surface text-text-secondary border border-border font-sans text-xs rounded-card hover:bg-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              Tentar Novamente
            </button>
          )}

          {/* Result Feedback Badge */}
          {isChecked && (
            <span
              data-testid={`result-badge-${item.questionId}`}
              className={`font-mono text-xs font-bold px-2.5 py-1.5 rounded-badge flex items-center gap-1 ${
                isCorrect
                  ? 'text-correct-text bg-correct-tint border border-correct-text'
                  : 'text-incorrect-text bg-incorrect-tint border border-incorrect-text'
              }`}
            >
              {isCorrect ? 'Resposta Correta' : 'Resposta Incorreta'}
            </span>
          )}
        </div>

        {/* Pedagogical Justification Toggle & Report Feedback */}
        <div className="flex items-center gap-2">
          <ReportFeedbackButton questionId={item.questionId || question.id} />

          <button
            type="button"
            onClick={() => setIsExplanationOpen(!isExplanationOpen)}
            data-testid={`toggle-explanation-btn-${item.questionId}`}
            className="font-sans text-xs font-semibold text-text-secondary hover:text-text-primary flex items-center gap-1.5 px-3 py-2 border border-border rounded-card hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 text-text-tertiary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{isExplanationOpen ? 'Ocultar Justificativa' : 'Gabarito Comentado'}</span>
            <svg
              className={`w-3.5 h-3.5 text-text-tertiary transition-transform ${isExplanationOpen ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>


      {/* Pedagogical Justification Accordion Panel */}
      {isExplanationOpen && (
        <div
          data-testid={`explanation-panel-${item.questionId}`}
          className="mt-4 p-4 md:p-5 bg-surface-secondary border-l-4 border-text-primary rounded-r-card flex flex-col gap-2"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-text-primary uppercase tracking-wider">
              Justificativa Pedagógica & Gabarito Oficial
            </span>
            <span className="font-mono text-[10px] text-text-secondary bg-surface border border-border px-1.5 py-0.5 rounded">
              {item.certification || 'DP-900'}
            </span>
          </div>

          <div className="font-sans text-xs md:text-sm text-text-secondary leading-relaxed whitespace-pre-line mt-1">
            {question.explanation || 'Nenhuma explicação conceitual adicional registrada para esta questão.'}
          </div>

          {/* Quick promotion to Mastered when correct */}
          {isChecked && isCorrect && isPending && (
            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
              <span className="font-sans text-xs text-correct-text font-medium">
                Você acertou esta questão! Deseja marcá-la como dominada?
              </span>
              <button
                type="button"
                onClick={handleStatusToggle}
                className="px-3 py-1 bg-correct-tint text-correct-text border border-correct-text font-sans text-xs font-semibold rounded-card hover:bg-correct-text hover:text-bg transition-colors cursor-pointer"
              >
                Marcar como Dominada
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
