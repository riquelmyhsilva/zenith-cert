import React from 'react';
import type { GlobalExamMetrics } from '@zenith-cert/shared';

interface GlobalMetricsGridProps {
  metrics: GlobalExamMetrics;
}

export const GlobalMetricsGrid: React.FC<GlobalMetricsGridProps> = ({ metrics }) => {
  // Format total time spent
  const totalHours = Math.floor(metrics.totalTimeSpentSeconds / 3600);
  const totalMinutes = Math.floor((metrics.totalTimeSpentSeconds % 3600) / 60);
  const totalSeconds = metrics.totalTimeSpentSeconds % 60;
  
  let formattedTotalTime = `${totalMinutes}m`;
  if (totalHours > 0) {
    formattedTotalTime = `${totalHours}h ${totalMinutes}m`;
  } else if (totalMinutes === 0 && totalSeconds > 0) {
    formattedTotalTime = `${totalSeconds}s`;
  }

  // Format avg time per exam
  const avgExamMin = Math.floor(metrics.avgTimePerExamSeconds / 60);
  const avgExamSec = metrics.avgTimePerExamSeconds % 60;
  const formattedAvgExamTime = `${avgExamMin}m ${String(avgExamSec).padStart(2, '0')}s`;

  // Ratio of correct to total questions
  const correctPct =
    metrics.totalQuestionsAnswered > 0
      ? Math.round((metrics.totalCorrect / metrics.totalQuestionsAnswered) * 100)
      : 0;
  const incorrectPct = 100 - correctPct;

  const isAccuracyPassing = metrics.overallAccuracy >= 70;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
          INDICADORES GLOBAIS DE VOLUME E PRECISÃO
        </span>
        <span className="font-mono text-[11px] text-text-secondary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
          SESSÕES FINALIZADAS: {metrics.totalExams}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Total de Simulados Realizados */}
        <div
          data-testid="metric-total-exams"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Simulados Concluídos
            </span>
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-badge uppercase ${
                metrics.passRate >= 70
                  ? 'bg-correct-tint text-correct-text border border-correct-text'
                  : 'bg-review-tint text-review-text border border-review-text'
              }`}
            >
              {metrics.passRate}% APROVAÇÃO
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="font-mono text-3xl font-bold text-text-primary tabular-nums">
              {metrics.totalExams}
            </span>
            <span className="font-sans text-xs text-text-tertiary">
              sessões submetidas
            </span>
          </div>

          <div className="font-sans text-xs text-text-secondary border-t border-border pt-2.5 flex justify-between items-center">
            <span>Aprovados: <strong className="font-mono text-text-primary">{metrics.passedExams}</strong></span>
            <span>Reprovados: <strong className="font-mono text-text-primary">{metrics.totalExams - metrics.passedExams}</strong></span>
          </div>
        </div>

        {/* 2. Total de Questões Respondidas */}
        <div
          data-testid="metric-total-questions"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Questões Respondidas
            </span>
            <span className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
              VOLUME TOTAL
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="font-mono text-3xl font-bold text-text-primary tabular-nums">
              {metrics.totalQuestionsAnswered}
            </span>
            <span className="font-sans text-xs text-text-tertiary">
              itens avaliados
            </span>
          </div>

          <div className="font-sans text-xs text-text-secondary border-t border-border pt-2.5 flex justify-between items-center">
            <span>Ritmo médio:</span>
            <span className="font-mono font-semibold text-text-primary">
              {metrics.avgTimePerQuestionSeconds}s / questão
            </span>
          </div>
        </div>

        {/* 3. Distribuição de Resoluções (Acertos vs Erros) */}
        <div
          data-testid="metric-resolution-distribution"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Distribuição de Resoluções
            </span>
            <span className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
              ACERTOS × ERROS
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-correct-text tabular-nums">
                {metrics.totalCorrect}
              </span>
              <span className="font-sans text-xs text-text-secondary">acertos</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-incorrect-text tabular-nums">
                {metrics.totalIncorrect}
              </span>
              <span className="font-sans text-xs text-text-secondary">erros</span>
            </div>
          </div>

          {/* Visual split progress bar */}
          <div className="flex flex-col gap-1.5 border-t border-border pt-2.5">
            <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden flex">
              <div
                className="h-full bg-correct-text transition-all duration-150"
                style={{ width: `${correctPct}%` }}
                title={`${metrics.totalCorrect} acertos (${correctPct}%)`}
              />
              <div
                className="h-full bg-incorrect-text transition-all duration-150"
                style={{ width: `${incorrectPct}%` }}
                title={`${metrics.totalIncorrect} erros (${incorrectPct}%)`}
              />
            </div>
            <div className="flex justify-between font-mono text-[10px] text-text-tertiary">
              <span>{correctPct}% assertividade</span>
              <span>{incorrectPct}% erro</span>
            </div>
          </div>
        </div>

        {/* 4. Taxa de Aproveitamento Geral (Acurácia) */}
        <div
          data-testid="metric-accuracy"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Acurácia Geral
            </span>
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-badge uppercase ${
                isAccuracyPassing
                  ? 'bg-correct-tint text-correct-text border border-correct-text'
                  : 'bg-incorrect-tint text-incorrect-text border border-incorrect-text'
              }`}
            >
              {isAccuracyPassing ? 'ACIMA DO CORTE' : 'ABAIXO DO CORTE'}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="font-mono text-3xl font-bold text-text-primary tabular-nums">
              {metrics.overallAccuracy}%
            </span>
            <span className="font-sans text-xs text-text-tertiary">
              aproveitamento total
            </span>
          </div>

          <div className="font-sans text-xs text-text-secondary border-t border-border pt-2.5 flex justify-between items-center">
            <span>Corte Oficial:</span>
            <span className="font-mono font-semibold text-text-primary">70% (700 pts)</span>
          </div>
        </div>

        {/* 5. Média de Desempenho por Simulado */}
        <div
          data-testid="metric-avg-score"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Média por Simulado
            </span>
            <span className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
              ARITMÉTICA
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="font-mono text-3xl font-bold text-text-primary tabular-nums">
              {metrics.avgScorePercentage}%
            </span>
            <span className="font-mono text-sm text-text-tertiary">
              (~{metrics.avgScaledScore} pts)
            </span>
          </div>

          <div className="font-sans text-xs text-text-secondary border-t border-border pt-2.5 flex justify-between items-center">
            <span>Escala oficial:</span>
            <span className="font-mono font-semibold text-text-primary">
              {metrics.avgScaledScore} / 1000
            </span>
          </div>
        </div>

        {/* 6. Tempo de Estudo & Ritmo */}
        <div
          data-testid="metric-study-time"
          className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between hover:border-border-strong transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
              Tempo Total de Simulado
            </span>
            <span className="font-mono text-[10px] font-semibold text-text-secondary bg-surface-secondary border border-border px-2 py-0.5 rounded-badge">
              ACUMULADO
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="font-mono text-3xl font-bold text-text-primary tabular-nums">
              {formattedTotalTime}
            </span>
            <span className="font-sans text-xs text-text-tertiary">
              em provas
            </span>
          </div>

          <div className="font-sans text-xs text-text-secondary border-t border-border pt-2.5 flex justify-between items-center">
            <span>Média por sessão:</span>
            <span className="font-mono font-semibold text-text-primary">
              {formattedAvgExamTime}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
