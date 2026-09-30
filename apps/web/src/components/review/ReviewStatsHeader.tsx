import React from 'react';

interface ReviewStatsHeaderProps {
  stats: {
    total: number;
    pending: number;
    resolved: number;
    masteryRate: number;
  };
  onPracticePending?: () => void;
  certificationBadge?: string;
}

export const ReviewStatsHeader: React.FC<ReviewStatsHeaderProps> = ({
  stats,
  onPracticePending,
  certificationBadge,
}) => {
  return (
    <div className="bg-surface border border-border rounded-card p-4 md:p-6 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              PAINEL DE REVISÃO
            </span>
            {certificationBadge && (
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-surface-secondary text-text-primary border border-border rounded-badge uppercase">
                {certificationBadge}
              </span>
            )}
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-review-tint text-review-text border border-review-text rounded-badge">
              REPOSITÓRIO PERSISTENTE
            </span>
          </div>
          <h2 className="font-sans text-xl font-semibold text-text-primary">
            Gestão de Questões Sinalizadas
          </h2>
          <p className="font-sans text-xs text-text-secondary mt-0.5">
            Retente itens isoladamente com validação em tempo real e consolide os conceitos das alternativas.
          </p>
        </div>

        {stats.pending > 0 && onPracticePending && (
          <button
            type="button"
            onClick={onPracticePending}
            data-testid="practice-pending-btn"
            className="self-start md:self-auto px-4 py-2 bg-text-primary text-bg font-sans text-xs font-semibold rounded-card hover:opacity-90 transition-opacity flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span>Praticar Todas as Pendentes ({stats.pending})</span>
          </button>
        )}
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
        <div className="flex flex-col">
          <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
            {stats.total}
          </span>
          <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
            Total Sinalizadas
          </span>
        </div>

        <div className="flex flex-col sm:border-l border-border sm:pl-4">
          <span className="font-mono text-xl font-bold text-review-text tabular-nums">
            {stats.pending}
          </span>
          <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
            Pendentes de Estudo
          </span>
        </div>

        <div className="flex flex-col sm:border-l border-border sm:pl-4">
          <span className="font-mono text-xl font-bold text-correct-text tabular-nums">
            {stats.resolved}
          </span>
          <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
            Concluídas / Dominadas
          </span>
        </div>

        <div className="flex flex-col sm:border-l border-border sm:pl-4">
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
              {stats.masteryRate}%
            </span>
          </div>
          <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
            Taxa de Domínio
          </span>
        </div>
      </div>
    </div>
  );
};
