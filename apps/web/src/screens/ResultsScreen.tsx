import React, { useState, useMemo, useCallback } from 'react';
import {
  evaluateQuestionAnswer,
  type ExamAttempt,
  type Question,
  type UserAnswersMap,
  type ReviewItem,
} from '@zenith-cert/shared';
import { useAuth } from '../hooks/useAuth';
import { getQuestionKey, saveReviewItem, removeReviewItem } from '../lib/reviewService';
import { getScoreTextClass } from '../lib/scoreColor';
import { CertificationBadge } from '../components/common/CertificationBadge';
import { QuestionResultItem } from '../components/results/QuestionResultItem';

interface ResultsScreenProps {
  attempt: ExamAttempt;
  questions: Question[];
  userAnswers: UserAnswersMap;
  flaggedQuestions: Set<number>;
  isAdmin?: boolean;
  onRetryAll: () => void;
  onRetryFailed: () => void;
  onReturnHub: () => void;
  onOpenReview?: () => void;
}

function formatPlural(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  attempt,
  questions,
  userAnswers,
  flaggedQuestions,
  isAdmin: propIsAdmin,
  onRetryAll,
  onRetryFailed,
  onReturnHub,
  onOpenReview,
}) => {
  const { user, isAdmin: authIsAdmin } = useAuth();
  const isAdmin = propIsAdmin ?? authIsAdmin;

  const [filter, setFilter] = useState<'all' | 'incorrect' | 'flagged'>('all');
  const [flaggedSet, setFlaggedSet] = useState<Set<number>>(() => new Set(flaggedQuestions));
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(() => new Set());

  const minutes = Math.floor(attempt.timeSpentSeconds / 60);
  const seconds = attempt.timeSpentSeconds % 60;
  const formattedTime = `${minutes}m ${seconds}s`;

  const incorrectCount = attempt.totalQuestions - attempt.correctCount;
  const flaggedCount = flaggedSet.size;
  const scoreColorClass = getScoreTextClass(attempt.scorePercentage);

  const handleToggleExpand = useCallback((idx: number) => {
    setExpandedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  }, []);

  const filteredQuestions = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => {
        const answer = userAnswers[idx];
        const isCorrect = evaluateQuestionAnswer(q, answer);
        const isFlagged = flaggedSet.has(idx);

        if (filter === 'incorrect' && isCorrect) return false;
        if (filter === 'flagged' && !isFlagged) return false;
        return true;
      });
  }, [questions, userAnswers, flaggedSet, filter]);

  const handleExpandAll = useCallback(() => {
    setExpandedIndices(new Set(filteredQuestions.map(({ idx }) => idx)));
  }, [filteredQuestions]);

  const handleCollapseAll = useCallback(() => {
    setExpandedIndices(new Set());
  }, []);

  const handleToggleFlag = useCallback(
    async (idx: number) => {
      const q = questions[idx];
      if (!q) return;

      const willBeFlagged = !flaggedSet.has(idx);

      setFlaggedSet((prev) => {
        const next = new Set(prev);
        if (willBeFlagged) {
          next.add(idx);
        } else {
          next.delete(idx);
        }
        return next;
      });

      const qId = getQuestionKey(q, idx);

      if (willBeFlagged) {
        const isCorrect = evaluateQuestionAnswer(q, userAnswers[idx]);
        const reviewItem: ReviewItem = {
          id: qId,
          userId: user?.uid || 'local_user',
          questionId: qId,
          certification: q.certification || attempt.certification || 'DP-900',
          topic: q.topic || 'Conceitos gerais',
          questionText: q.questionText,
          imageUrl: q.imageUrl,
          imageAlt: q.imageAlt,
          questionType: q.questionType,
          flagged_for_review: true,
          status: 'pending',
          flaggedAt: new Date().toISOString(),
          resolvedAt: null,
          lastAttemptAt: new Date().toISOString(),
          lastAnswer: userAnswers[idx] ?? null,
          lastIsCorrect: isCorrect,
          attemptsCount: 1,
          sourceQuestionNumber: q.sourceQuestionNumber,
          questionSnapshot: q,
        };

        try {
          await saveReviewItem(user?.uid, reviewItem);
        } catch (err) {
          console.warn('[ResultsScreen] Error saving review item:', err);
        }
      } else {
        try {
          await removeReviewItem(user?.uid, qId);
        } catch (err) {
          console.warn('[ResultsScreen] Error removing review item:', err);
        }
      }
    },
    [questions, flaggedSet, userAnswers, user, attempt.certification]
  );

  return (
    <div className="min-h-screen bg-surface text-text-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-20 flex flex-col gap-8">
        {/* Top back link */}
        <div>
          <button
            type="button"
            onClick={onReturnHub}
            className="font-sans text-sm font-medium text-text-secondary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-sm"
          >
            <span aria-hidden="true">←</span>
            <span>Voltar para Início</span>
          </button>
        </div>

        {/* Hero Result Card */}
        <section className="bg-surface border border-outline rounded-card p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <CertificationBadge
                code={attempt.certification || 'DP-900'}
                size="md"
                className="w-12 h-12 shrink-0"
              />
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-outline rounded-badge text-text-primary">
                    {attempt.certification || 'DP-900'}
                  </span>
                  <span
                    data-testid="results-status-badge"
                    className={`font-sans text-xs font-semibold px-2.5 py-0.5 rounded-badge border ${
                      attempt.passed
                        ? 'bg-success-container text-success-on-container border-success'
                        : 'bg-warning-container text-warning-on-container border-warning'
                    }`}
                  >
                    {attempt.passed ? 'Aprovado' : 'Abaixo da nota de corte'}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-text-primary tracking-[-0.02em] leading-tight">
                  Resultado do simulado
                </h1>

                <p className="font-sans text-sm text-text-secondary max-w-[600px] leading-relaxed">
                  {attempt.passed
                    ? 'Você alcançou a pontuação mínima de corte (700/1000). Revise os detalhes abaixo se desejar consolidar algum domínio.'
                    : 'Você ainda não atingiu a pontuação mínima de corte (700/1000). Revise as questões abaixo para reforçar os pontos pendentes.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end shrink-0">
              <div className="flex items-baseline gap-1.5">
                <span className={`font-display text-4xl sm:text-5xl font-semibold leading-none tabular-nums ${scoreColorClass}`}>
                  {attempt.scaledScore}
                </span>
                <span className="font-mono text-base text-text-secondary tabular-nums">/ 1000</span>
              </div>
              <span className={`font-sans text-sm font-medium mt-1 tabular-nums ${scoreColorClass}`}>
                {attempt.scorePercentage}% de acerto
              </span>
            </div>
          </div>

          {/* Summary Metrics Strip (single container with dividers) */}
          <div className="bg-surface border border-outline rounded-card grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-outline overflow-hidden">
            <div className="px-5 py-4 flex flex-col gap-0.5">
              <span className="font-display text-2xl font-semibold text-success tabular-nums">
                {attempt.correctCount}
              </span>
              <span className="font-sans text-xs text-text-secondary">
                {attempt.correctCount === 1 ? 'Acerto' : 'Acertos'}
              </span>
            </div>
            <div className="px-5 py-4 flex flex-col gap-0.5">
              <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
                {incorrectCount}
              </span>
              <span className="font-sans text-xs text-text-secondary">
                {incorrectCount === 1 ? 'Erro' : 'Erros'}
              </span>
            </div>
            <div className="px-5 py-4 flex flex-col gap-0.5">
              <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
                {formattedTime}
              </span>
              <span className="font-sans text-xs text-text-secondary">
                Tempo decorrido
              </span>
            </div>
          </div>

          {/* Action Row (single filled --primary CTA) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onRetryAll}
              className="px-5 py-2.5 bg-primary text-on-primary font-sans text-sm font-semibold rounded-card hover:bg-primary-hover transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Refazer simulado
            </button>

            <button
              type="button"
              disabled={incorrectCount === 0}
              onClick={onRetryFailed}
              className="px-4 py-2.5 bg-surface text-text-primary border border-outline-strong font-sans text-sm font-medium rounded-card hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Refazer apenas as erradas
            </button>

            {onOpenReview && (
              <button
                type="button"
                onClick={onOpenReview}
                data-testid="results-to-review-btn"
                className="px-4 py-2.5 bg-surface text-warning-text border border-outline-strong font-sans text-sm font-medium rounded-card hover:bg-warning-container transition-colors inline-flex items-center gap-1.5 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                </svg>
                <span>
                  Área de revisão{flaggedCount > 0 ? ` (${formatPlural(flaggedCount, 'marcada', 'marcadas')})` : ''}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onReturnHub}
              className="px-4 py-2.5 bg-surface text-text-primary border border-outline-strong font-sans text-sm font-medium rounded-card hover:bg-surface-subtle transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              Voltar ao início
            </button>
          </div>
        </section>

        {/* Domain Breakdown (single flat card with horizontal dividers) */}
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Desempenho por domínio
            </h2>
            <span className="font-sans text-sm text-text-secondary tabular-nums">
              Nota de corte: 70%
            </span>
          </div>

          <div className="bg-surface border border-outline rounded-card divide-y divide-outline overflow-hidden">
            {Object.values(attempt.topicBreakdown).map((topic, tIdx) => {
              const pct = topic.total > 0 ? Math.round((topic.correct / topic.total) * 100) : 0;
              let evalLabel = 'Adequado';
              if (pct < 70) evalLabel = 'Abaixo do esperado';
              else if (pct >= 90) evalLabel = 'Excelente';

              return (
                <div key={tIdx} className="px-5 sm:px-6 py-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <span className="font-display text-sm sm:text-base font-semibold text-text-primary">
                      {topic.name}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-sans text-xs text-text-secondary">
                        {evalLabel}
                      </span>
                      <span className={`font-mono text-xs sm:text-sm font-semibold tabular-nums ${getScoreTextClass(pct)}`}>
                        {pct}% ({topic.correct}/{topic.total})
                      </span>
                    </div>
                  </div>

                  <div className="h-1 bg-outline rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-text transition-[width] duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Question Review Section */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Revisão detalhada das questões
              </h2>
              <p className="font-sans text-sm text-text-secondary mt-0.5">
                Clique em cada questão para expandir o comparativo da sua resposta com o gabarito.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExpandAll}
                data-testid="expand-all-btn"
                className="px-3 py-1.5 font-sans text-xs font-medium text-text-primary bg-surface border border-outline-strong rounded-card hover:bg-surface-subtle transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                Expandir todas
              </button>
              <button
                type="button"
                onClick={handleCollapseAll}
                data-testid="collapse-all-btn"
                className="px-3 py-1.5 font-sans text-xs font-medium text-text-primary bg-surface border border-outline-strong rounded-card hover:bg-surface-subtle transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                Recolher todas
              </button>
            </div>
          </div>

          {/* Filter Track (--surface-subtle container) */}
          <div>
            <div className="inline-flex flex-wrap gap-1 p-1 bg-surface-subtle border border-outline rounded-card font-sans text-xs">
              <button
                type="button"
                onClick={() => setFilter('all')}
                data-testid="filter-all-btn"
                className={`px-3 py-1.5 rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
                  filter === 'all'
                    ? 'bg-surface text-text-primary border border-outline font-semibold'
                    : 'bg-transparent text-text-secondary border border-transparent hover:text-text-primary'
                }`}
              >
                <span>Todas</span>
                <span className="font-mono text-[11px] text-text-secondary tabular-nums">
                  {questions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('incorrect')}
                data-testid="filter-incorrect-btn"
                className={`px-3 py-1.5 rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
                  filter === 'incorrect'
                    ? 'bg-surface text-text-primary border border-outline font-semibold'
                    : 'bg-transparent text-text-secondary border border-transparent hover:text-text-primary'
                }`}
              >
                <span>Erradas</span>
                <span className="font-mono text-[11px] text-text-secondary tabular-nums">
                  {incorrectCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('flagged')}
                data-testid="filter-flagged-btn"
                className={`px-3 py-1.5 rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${
                  filter === 'flagged'
                    ? 'bg-surface text-text-primary border border-outline font-semibold'
                    : 'bg-transparent text-text-secondary border border-transparent hover:text-text-primary'
                }`}
              >
                <span>Revisão</span>
                <span className={`font-mono text-[11px] tabular-nums ${flaggedCount > 0 ? 'text-warning-text font-semibold' : 'text-text-secondary'}`}>
                  {flaggedCount}
                </span>
              </button>
            </div>
          </div>

          {/* Filtered Empty State */}
          {filteredQuestions.length === 0 && (
            <div
              data-testid="results-filter-empty"
              className="p-8 bg-surface border border-outline rounded-card text-center flex flex-col items-center gap-3"
            >
              <span className="font-sans text-sm text-text-secondary">
                {filter === 'incorrect'
                  ? 'Parabéns! Você acertou todas as questões deste simulado.'
                  : filter === 'flagged'
                  ? 'Nenhuma questão marcada para revisão neste simulado. Use o botão "Marcar" em cada questão para salvá-la na sua revisão.'
                  : 'Nenhuma questão encontrada.'}
              </span>
              {filter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="px-3.5 py-1.5 bg-surface border border-outline-strong rounded-card font-sans text-xs font-medium text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
                >
                  Ver todas as questões
                </button>
              )}
            </div>
          )}

          {/* Accordion Questions List */}
          <div className="flex flex-col gap-3">
            {filteredQuestions.map(({ q, idx }) => (
              <QuestionResultItem
                key={idx}
                question={q}
                questionIndex={idx}
                userAnswer={userAnswers[idx]}
                isFlagged={flaggedSet.has(idx)}
                isExpanded={expandedIndices.has(idx)}
                isAdmin={isAdmin}
                onToggleExpand={() => handleToggleExpand(idx)}
                onToggleFlag={handleToggleFlag}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
