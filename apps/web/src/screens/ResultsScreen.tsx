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

  // Toggle individual question accordion expand / collapse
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

  // Filtered question list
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

  // Expand all currently filtered questions
  const handleExpandAll = useCallback(() => {
    setExpandedIndices(new Set(filteredQuestions.map(({ idx }) => idx)));
  }, [filteredQuestions]);

  // Collapse all questions
  const handleCollapseAll = useCallback(() => {
    setExpandedIndices(new Set());
  }, []);

  // Post-exam Flag / Unflag for Review handler
  const handleToggleFlag = useCallback(
    async (idx: number) => {
      const q = questions[idx];
      if (!q) return;

      const willBeFlagged = !flaggedSet.has(idx);

      // Optimistic local state update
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
          topic: q.topic || 'Conceitos Gerais',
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
    <div className="max-w-[840px] mx-auto p-4 md:p-6 pb-20">
      {/* Hero Score Card */}
      <div className="bg-surface border border-border rounded-card p-6 md:p-8 text-center mb-8 shadow-sm">
        {/* Status Badge */}
        <div className="mb-4">
          <span
            data-testid="results-status-badge"
            className={`font-mono text-xs font-bold tracking-wider px-3 py-1 rounded-badge inline-block ${
              attempt.passed
                ? 'bg-correct-tint text-correct-text border border-correct-text'
                : 'bg-incorrect-tint text-incorrect-text border border-incorrect-text'
            }`}
          >
            {attempt.passed ? 'APROVADO' : 'NÃO APROVADO'}
          </span>
        </div>

        {/* Hero Number (Plex Mono 52px 700) */}
        <div className="flex items-baseline justify-center gap-2 mb-1">
          <span className="font-mono text-4xl md:text-5xl font-bold text-text-primary leading-none tabular-nums">
            {attempt.scaledScore}
          </span>
          <span className="font-mono text-lg md:text-xl text-text-tertiary">/ 1000</span>
        </div>

        <div className="font-mono text-sm text-text-secondary mb-4">
          {attempt.scorePercentage}% de aproveitamento geral
        </div>

        {/* Passing Line Marker */}
        <div className="inline-block p-2 px-4 mb-4 bg-surface-secondary border border-border rounded-badge">
          <span className="font-mono text-[11px] font-medium text-text-secondary tracking-wider">
            LINHA DE CORTE OFICIAL: 700 PONTOS (70%)
          </span>
        </div>

        <p className="font-sans text-sm text-text-secondary max-w-[580px] mx-auto leading-relaxed mb-6">
          {attempt.passed
            ? 'Parabéns! Você alcançou a pontuação necessária para aprovação no exame oficial.'
            : 'Você não atingiu a pontuação mínima de corte de 700 pontos. Revise as questões abaixo para reforçar seus conhecimentos.'}
        </p>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-secondary border border-border rounded-card p-4 mb-6">
          <div className="flex flex-col">
            <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
              {attempt.correctCount}
            </span>
            <span className="font-mono text-[11px] text-text-tertiary tracking-wider">ACERTOS</span>
          </div>
          <div className="flex flex-col sm:border-l border-border sm:pl-4">
            <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
              {incorrectCount}
            </span>
            <span className="font-mono text-[11px] text-text-tertiary tracking-wider">ERROS</span>
          </div>
          <div className="flex flex-col sm:border-l border-border sm:pl-4">
            <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
              {formattedTime}
            </span>
            <span className="font-mono text-[11px] text-text-tertiary tracking-wider">TEMPO DECORRIDO</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRetryAll}
            className="px-4 py-2.5 bg-text-primary text-bg font-sans text-xs sm:text-sm font-medium rounded-card hover:opacity-90 transition-opacity cursor-pointer"
          >
            Refazer Simulado
          </button>

          <button
            type="button"
            disabled={incorrectCount === 0}
            onClick={onRetryFailed}
            className="px-4 py-2.5 bg-surface text-text-primary border border-border font-sans text-xs sm:text-sm font-medium rounded-card hover:bg-surface-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Refazer Apenas as Erradas
          </button>

          {onOpenReview && (
            <button
              type="button"
              onClick={onOpenReview}
              data-testid="results-to-review-btn"
              className="px-4 py-2.5 bg-surface text-review-text border border-review-text font-sans text-xs sm:text-sm font-medium rounded-card hover:bg-review-tint transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-4 h-4 text-review-text fill-current" viewBox="0 0 24 24">
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
              <span>Área de Revisão {flaggedCount > 0 && `(${flaggedCount} Marcadas)`}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnHub}
            className="px-4 py-2.5 bg-surface text-text-primary border border-border font-sans text-xs sm:text-sm font-medium rounded-card hover:bg-surface-secondary transition-colors cursor-pointer"
          >
            Voltar ao Hub
          </button>
        </div>
      </div>

      {/* Domain Breakdown Section */}
      <div className="mb-8">
        <h3 className="font-sans text-lg font-semibold text-text-primary mb-4">
          Desempenho por Domínio do Exame
        </h3>

        <div className="flex flex-col gap-3">
          {Object.values(attempt.topicBreakdown).map((topic, tIdx) => {
            const pct = topic.total > 0 ? Math.round((topic.correct / topic.total) * 100) : 0;
            let evalLabel = 'Adequado';
            if (pct < 70) evalLabel = 'Abaixo do esperado';
            else if (pct >= 90) evalLabel = 'Excelente';

            return (
              <div key={tIdx} className="bg-surface border border-border rounded-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-text-primary uppercase">
                    {topic.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-text-secondary bg-surface-secondary border border-border px-1.5 py-0.5 rounded">
                      {evalLabel}
                    </span>
                    <span className="font-mono text-xs font-semibold text-text-primary tabular-nums">
                      {pct}% ({topic.correct}/{topic.total})
                    </span>
                  </div>
                </div>

                <div className="h-1.5 bg-surface-secondary border border-border rounded-badge overflow-hidden">
                  <div className="h-full bg-text-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Question Review Section */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-sans text-lg font-semibold text-text-primary">
              Revisão Detalhada das Questões
            </h3>
            <p className="font-sans text-xs text-text-tertiary mt-0.5">
              Clique em cada questão para expandir o comparativo detalhado da sua resposta com o gabarito.
            </p>
          </div>

          {/* Quick Expand / Collapse All */}
          <div className="flex items-center gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={handleExpandAll}
              data-testid="expand-all-btn"
              className="px-2.5 py-1 text-text-secondary bg-surface border border-border rounded-badge hover:text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
            >
              Expandir Todas
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              data-testid="collapse-all-btn"
              className="px-2.5 py-1 text-text-secondary bg-surface border border-border rounded-badge hover:text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
            >
              Recolher Todas
            </button>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2 font-mono text-xs mb-4">
          <button
            type="button"
            onClick={() => setFilter('all')}
            data-testid="filter-all-btn"
            className={`px-3 py-1.5 border rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'all'
                ? 'bg-text-primary text-bg border-text-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            <span>Todas as Questões</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
              filter === 'all' ? 'bg-bg/20 text-bg' : 'bg-surface-secondary text-text-tertiary'
            }`}>
              {questions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('incorrect')}
            data-testid="filter-incorrect-btn"
            className={`px-3 py-1.5 border rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'incorrect'
                ? 'bg-text-primary text-bg border-text-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            <span>Apenas Erradas</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
              filter === 'incorrect' ? 'bg-bg/20 text-bg' : 'bg-surface-secondary text-text-tertiary'
            }`}>
              {incorrectCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('flagged')}
            data-testid="filter-flagged-btn"
            className={`px-3 py-1.5 border rounded-badge transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'flagged'
                ? 'bg-text-primary text-bg border-text-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
            }`}
          >
            <span>Marcadas p/ Revisão</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
              filter === 'flagged' ? 'bg-bg/20 text-bg' : 'bg-review-tint text-review-text'
            }`}>
              {flaggedCount}
            </span>
          </button>
        </div>

        {/* Filtered Empty State */}
        {filteredQuestions.length === 0 && (
          <div
            data-testid="results-filter-empty"
            className="p-8 bg-surface border border-border rounded-card text-center flex flex-col items-center gap-2.5 my-4"
          >
            <span className="font-sans text-sm text-text-secondary">
              {filter === 'incorrect'
                ? 'Parabéns! Você acertou todas as questões deste simulado.'
                : filter === 'flagged'
                ? 'Nenhuma questão marcada para revisão neste simulado. Use o botão "Marcar" em cada questão para salvá-la no seu Caderno de Revisão.'
                : 'Nenhuma questão encontrada.'}
            </span>
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-3 py-1 border border-border rounded-badge font-sans text-xs text-text-primary hover:bg-surface-secondary transition-colors"
              >
                Ver Todas as Questões
              </button>
            )}
          </div>
        )}

        {/* Accordion Questions List */}
        <div className="flex flex-col gap-3.5">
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
      </div>
    </div>
  );
};
