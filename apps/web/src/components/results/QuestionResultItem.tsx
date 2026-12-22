import React, { useState } from 'react';
import {
  evaluateQuestionAnswer,
  type Question,
  type UserAnswerValue,
} from '@zenith-cert/shared';
import { QuestionComparisonView } from './QuestionComparisonView';
import { CaseStudyPanel } from '../exam/CaseStudyPanel';
import { AdminReviewToggle } from '../ui/AdminReviewToggle';
import { AdminVerifyToggle } from '../ui/AdminVerifyToggle';
import { AdminEditQuestionButton } from '../ui/AdminEditQuestionButton';
import { ReportFeedbackButton } from '../ui/ReportFeedbackButton';

interface QuestionResultItemProps {
  question: Question;
  questionIndex: number;
  userAnswer?: UserAnswerValue;
  isFlagged: boolean;
  isExpanded: boolean;
  isAdmin?: boolean;
  onToggleExpand: () => void;
  onToggleFlag: (index: number) => void;
}

export const QuestionResultItem: React.FC<QuestionResultItemProps> = ({
  question,
  questionIndex,
  userAnswer,
  isFlagged,
  isExpanded,
  isAdmin = false,
  onToggleExpand,
  onToggleFlag,
}) => {
  const [, setForceUpdate] = useState(0);
  const isCorrect = evaluateQuestionAnswer(question, userAnswer);

  const typeLabels: Record<string, string> = {
    single_choice: 'Escolha única',
    multiple_choice: 'Múltipla escolha',
    dropdown: 'Menu suspenso',
    yes_no_grid: 'Grade Sim / Não',
    drag_and_drop: 'Arrastar e soltar',
  };

  return (
    <div
      data-testid={`question-result-item-${questionIndex}`}
      className={`bg-surface border rounded-card transition-colors overflow-hidden ${
        isExpanded ? 'border-outline-strong' : 'border-outline hover:border-outline-strong'
      }`}
    >
      {/* Collapsed Header Row */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onClick={onToggleExpand}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        className="w-full text-left px-5 py-4 flex flex-col gap-2 cursor-pointer select-none bg-surface hover:bg-surface-subtle transition-colors outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-text"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div
              className={`w-5 h-5 flex items-center justify-center text-text-secondary transition-transform duration-150 shrink-0 ${
                isExpanded ? 'rotate-180 text-text-primary' : ''
              }`}
              aria-hidden="true"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <span className="font-mono text-xs font-semibold text-text-primary px-2 py-0.5 bg-surface border border-outline rounded-badge tabular-nums">
              Questão {questionIndex + 1}
            </span>

            <span className="font-sans text-xs text-text-secondary hidden sm:inline">
              {typeLabels[question.questionType] || 'Questão'}
            </span>

            <span className="font-sans text-xs text-text-secondary pl-2 border-l border-outline truncate max-w-[180px] sm:max-w-[260px]">
              {question.topic}
            </span>

            {isAdmin && question.sourceQuestionNumber !== undefined && (
              <span
                data-testid="admin-debug-source-review"
                className="font-mono text-[10px] font-medium text-text-secondary bg-surface border border-outline px-1.5 py-0.5 rounded-badge flex items-center gap-1"
                title="Número da questão na fonte original de extração (Admin Debug)"
              >
                <span>Fonte:</span>
                <span className="text-text-primary tabular-nums">Q#{question.sourceQuestionNumber}</span>
              </span>
            )}

            {isAdmin && question.id && (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <AdminReviewToggle
                  questionId={question.id}
                  certification={question.certification || 'DP-900'}
                  needsReview={question.needsReview}
                  size="sm"
                  onToggle={(val) => {
                    question.needsReview = val;
                  }}
                />
                <AdminVerifyToggle
                  questionId={question.id}
                  certification={question.certification || 'DP-900'}
                  verifiedByAdmin={question.verifiedByAdmin}
                  size="sm"
                  onToggle={(val) => {
                    question.verifiedByAdmin = val;
                  }}
                />
                <AdminEditQuestionButton
                  question={question}
                  certification={question.certification || 'DP-900'}
                  size="sm"
                  onSaved={(updated) => {
                    if (!updated.imageUrl) {
                      delete question.imageUrl;
                      delete question.imageAlt;
                    }
                    Object.assign(question, updated);
                    setForceUpdate((c) => c + 1);
                  }}
                />
              </div>
            )}

            {isFlagged && (
              <span
                data-testid={`flagged-badge-${questionIndex}`}
                className="font-sans text-xs font-medium text-warning-on-container bg-warning-container px-2 py-0.5 rounded-badge border border-warning flex items-center gap-1"
              >
                <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                </svg>
                <span>Marcada</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(questionIndex);
              }}
              data-testid={`quick-toggle-flag-btn-${questionIndex}`}
              title={isFlagged ? 'Desmarcar da revisão' : 'Marcar para revisão'}
              className={`px-2.5 py-1 rounded-badge border font-sans text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
                isFlagged
                  ? 'bg-warning-container text-warning-text border-warning hover:opacity-90'
                  : 'bg-surface text-text-secondary border-outline-strong hover:text-text-primary hover:bg-surface-subtle'
              }`}
            >
              <svg
                className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : 'fill-none'}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
              <span className="sr-only sm:not-sr-only">
                {isFlagged ? 'Marcada' : 'Marcar'}
              </span>
            </button>

            <span
              data-testid={`status-badge-q-${questionIndex}`}
              className={`font-sans text-xs font-semibold px-2.5 py-1 rounded-badge border ${
                isCorrect
                  ? 'text-success-on-container bg-success-container border-success'
                  : 'text-error-on-container bg-error-container border-error'
              }`}
            >
              {isCorrect ? 'Correto' : 'Incorreto'}
            </span>
          </div>
        </div>

        {!isExpanded && (
          <div className="font-sans text-sm text-text-secondary line-clamp-1 pl-7 pr-2">
            {question.questionText}
          </div>
        )}
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div
          data-testid={`question-expanded-content-${questionIndex}`}
          className="px-5 sm:px-6 py-5 border-t border-outline bg-surface flex flex-col gap-5"
        >
          {question.scenarioText && (
            <CaseStudyPanel
              scenarioText={question.scenarioText}
              stepInfo={question.scenarioStep}
            />
          )}

          <div>
            <span className="font-sans text-xs font-medium text-text-secondary block mb-1.5">
              Enunciado da questão
            </span>
            <div className="font-sans text-base font-normal text-text-primary leading-relaxed whitespace-pre-line max-w-prose">
              {question.questionText}
            </div>
            {question.imageUrl && (
              <div className="my-4 flex justify-center sm:justify-start" data-testid="question-image-container">
                <img
                  src={question.imageUrl}
                  alt={question.imageAlt || question.questionText.slice(0, 120)}
                  data-testid="question-image"
                  className="max-w-full h-auto max-h-[440px] object-contain rounded-card border border-outline bg-surface"
                />
              </div>
            )}
          </div>

          {/* Comparison View */}
          <div className="p-4 sm:p-5 bg-surface border border-outline rounded-card">
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-outline gap-2">
              <span className="font-display text-sm font-semibold text-text-primary">
                Comparativo: sua resposta vs. gabarito
              </span>
              <span className="font-sans text-xs text-text-secondary">
                {typeLabels[question.questionType]}
              </span>
            </div>
            <QuestionComparisonView question={question} userAnswer={userAnswer} />
          </div>

          {/* Explanation Box (--surface-subtle) */}
          <div className="p-4 sm:p-5 bg-surface-subtle border border-outline rounded-card flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-text-primary">
                Explicação
              </span>
              <span className="font-mono text-xs font-semibold text-text-secondary bg-surface border border-outline px-2 py-0.5 rounded-badge">
                {question.certification || 'DP-900'}
              </span>
            </div>

            <p className="font-sans text-sm text-text-primary leading-relaxed whitespace-pre-line">
              {question.explanation || 'Nenhuma justificativa adicional registrada para esta questão.'}
            </p>
          </div>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-sans text-xs text-text-secondary">
                Resultado:{' '}
                <strong className={isCorrect ? 'text-success' : 'text-error'}>
                  {isCorrect ? 'Acerto' : 'Erro'}
                </strong>
              </span>
              {question.id && <ReportFeedbackButton questionId={question.id} size="sm" />}
            </div>

            <button
              type="button"
              onClick={() => onToggleFlag(questionIndex)}
              data-testid={`expanded-toggle-flag-btn-${questionIndex}`}
              className={`px-3.5 py-2 rounded-card font-sans text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
                isFlagged
                  ? 'bg-warning-container text-warning-text border border-warning hover:opacity-90'
                  : 'bg-surface text-text-primary border border-outline-strong hover:bg-surface-subtle'
              }`}
            >
              <svg
                className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : 'fill-none'}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
              <span>{isFlagged ? 'Marcada para revisão' : 'Marcar questão para revisão'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
