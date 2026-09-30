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
    single_choice: 'MÚLTIPLA ESCOLHA (ÚNICA)',
    multiple_choice: 'MÚLTIPLA ESCOLHA',
    dropdown: 'MENU SUSPENSO',
    yes_no_grid: 'GRADE SIM / NÃO',
    drag_and_drop: 'ARRASTAR E SOLTAR',
  };

  return (
    <div
      data-testid={`question-result-item-${questionIndex}`}
      className={`bg-surface border rounded-card transition-all duration-150 shadow-sm overflow-hidden ${
        isExpanded ? 'border-border-strong ring-1 ring-border-strong/40' : 'border-border hover:border-border-strong'
      }`}
    >
      {/* Nível 1 — Visão Colapsada / Header Bar (Progressive Disclosure - Clicável para expandir) */}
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
        className="w-full text-left p-4 sm:p-4.5 flex flex-col gap-2 cursor-pointer select-none bg-surface hover:bg-surface-secondary/40 transition-colors"
      >
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Expand / Collapse Chevron */}
            <div
              className={`w-5 h-5 flex items-center justify-center text-text-tertiary transition-transform duration-200 shrink-0 ${
                isExpanded ? 'rotate-180 text-text-primary' : ''
              }`}
              aria-hidden="true"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            {/* Question Number */}
            <span className="font-mono text-xs font-bold text-text-primary px-2 py-0.5 bg-surface-secondary border border-border rounded-badge">
              Questão {questionIndex + 1}
            </span>

            {/* Question Type */}
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-text-tertiary uppercase tracking-wider hidden xs:inline-block">
              {typeLabels[question.questionType] || 'QUESTÃO'}
            </span>

            {/* Topic Badge */}
            <span className="font-mono text-[11px] text-text-secondary uppercase pl-2 border-l border-border truncate max-w-[160px] sm:max-w-[240px]">
              {question.topic}
            </span>

            {/* Admin Debug Badge */}
            {isAdmin && question.sourceQuestionNumber !== undefined && (
              <span
                data-testid="admin-debug-source-review"
                className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-1.5 py-0.5 rounded flex items-center gap-1"
                title="Número da questão na fonte original de extração (Admin Debug)"
              >
                <span className="text-text-tertiary">FONTE:</span>
                <span className="text-text-primary tabular-nums">Q#{question.sourceQuestionNumber}</span>
              </span>
            )}

            {/* Admin Review Toggle, Verify Toggle & Edit Button */}
            {isAdmin && question.id && (
              <div className="flex items-center gap-1">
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

            {/* Review Flagged Badge */}
            {isFlagged && (
              <span
                data-testid={`flagged-badge-${questionIndex}`}
                className="font-mono text-[10px] font-bold text-review-text bg-review-tint px-2 py-0.5 rounded border border-review-text flex items-center gap-1"
              >
                <svg className="w-2.5 h-2.5 text-review-text fill-current" viewBox="0 0 24 24">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                </svg>
                <span>Marcada</span>
              </span>
            )}
          </div>

          {/* Right Action & Binary Status Badge */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Flag Button (Accessible directly from collapsed view) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(questionIndex);
              }}
              data-testid={`quick-toggle-flag-btn-${questionIndex}`}
              title={isFlagged ? 'Desmarcar do Caderno de Revisão' : 'Marcar para revisão pós-simulado'}
              className={`px-2.5 py-1 rounded-badge border font-sans text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                isFlagged
                  ? 'bg-review-tint text-review-text border-review-text hover:bg-review-text hover:text-white'
                  : 'bg-surface text-text-secondary border-border hover:border-text-secondary hover:text-text-primary hover:bg-surface-secondary'
              }`}
            >
              <svg
                className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : 'fill-none'}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
              <span className="sr-only sm:not-sr-only text-[11px] font-mono font-medium">
                {isFlagged ? 'Marcada' : 'Marcar'}
              </span>
            </button>

            {/* Binary Correct / Incorrect Badge (Combining Color and Explicit Text) */}
            <span
              data-testid={`status-badge-q-${questionIndex}`}
              className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-badge flex items-center gap-1 ${
                isCorrect
                  ? 'text-correct-text bg-correct-tint border border-correct-text'
                  : 'text-incorrect-text bg-incorrect-tint border border-incorrect-text'
              }`}
            >
              <span>{isCorrect ? 'Correto' : 'Incorreto'}</span>
            </span>
          </div>
        </div>

        {/* Collapsed Statement Snippet (Single-line preview preventing wall-of-text) */}
        {!isExpanded && (
          <div className="font-sans text-xs sm:text-sm text-text-secondary line-clamp-1 pl-7 pr-2 font-normal">
            {question.questionText}
          </div>
        )}
      </div>

      {/* Nível 2 — Visão Expandida (Deep Dive on Demand) */}
      {isExpanded && (
        <div
          data-testid={`question-expanded-content-${questionIndex}`}
          className="p-5 md:p-6 pt-3 border-t border-border bg-surface flex flex-col gap-6"
        >
          {/* Optional Case Study Panel */}
          {question.scenarioText && (
            <CaseStudyPanel
              scenarioText={question.scenarioText}
              stepInfo={question.scenarioStep}
            />
          )}

          {/* Full Question Statement */}
          <div>
            <span className="font-mono text-[10px] font-bold text-text-tertiary uppercase tracking-wider block mb-1.5">
              Enunciado Integral da Questão:
            </span>
            <div className="font-sans text-sm sm:text-base font-medium text-text-primary leading-relaxed whitespace-pre-line">
              {question.questionText}
            </div>
            {/* Optional Statement Image */}
            {question.imageUrl && (
              <div className="my-4 flex justify-center sm:justify-start" data-testid="question-image-container">
                <img
                  src={question.imageUrl}
                  alt={question.imageAlt || question.questionText.slice(0, 120)}
                  data-testid="question-image"
                  className="max-w-full h-auto max-h-[440px] object-contain rounded border border-border bg-surface"
                />
              </div>
            )}
          </div>

          {/* Question Comparison View (User Answer vs Official Gabarito) */}
          <div className="p-4 bg-surface-secondary/35 border border-border rounded-card">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Comparativo: Sua Resposta vs. Gabarito Oficial
              </span>
              <span className="font-mono text-[11px] text-text-tertiary uppercase">
                {typeLabels[question.questionType]}
              </span>
            </div>
            <QuestionComparisonView question={question} userAnswer={userAnswer} />
          </div>

          {/* Pedagogical Callout — Explicação Técnica Oficial */}
          <div className="p-4 sm:p-5 bg-surface-secondary border-l-4 border-text-primary rounded-r-card flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-text-primary uppercase tracking-wider">
                Justificativa Pedagógica & Gabarito Oficial
              </span>
              <span className="font-mono text-[10px] font-semibold text-text-secondary bg-surface border border-border px-2 py-0.5 rounded">
                {question.certification || 'DP-900'}
              </span>
            </div>

            <p className="font-sans text-xs sm:text-sm text-text-secondary leading-relaxed whitespace-pre-line mt-1">
              {question.explanation || 'Nenhuma justificativa técnica adicional registrada para esta questão.'}
            </p>
          </div>

          {/* Expanded Bottom Actions / Secondary Flag for Review Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-text-tertiary">
                Resultado:{' '}
                <strong className={isCorrect ? 'text-correct-text' : 'text-incorrect-text'}>
                  {isCorrect ? 'Acerto computado no exame' : 'Erro computado no exame'}
                </strong>
              </span>
              {question.id && <ReportFeedbackButton questionId={question.id} size="sm" />}
            </div>

            <button
              type="button"
              onClick={() => onToggleFlag(questionIndex)}
              data-testid={`expanded-toggle-flag-btn-${questionIndex}`}
              className={`px-4 py-2 rounded-card font-sans text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-sm ${
                isFlagged
                  ? 'bg-review-tint text-review-text border border-review-text hover:bg-review-text hover:text-white'
                  : 'bg-surface text-text-primary border border-border hover:bg-surface-secondary'
              }`}
            >
              <svg
                className={`w-4 h-4 ${isFlagged ? 'fill-current text-review-text' : 'fill-none text-text-secondary'}`}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
              <span>{isFlagged ? 'Marcada para Revisão no Caderno de Erros' : 'Marcar Questão para Revisão'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
