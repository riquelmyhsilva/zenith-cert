import React, { useState, useMemo } from 'react';
import type { ExamAttempt } from '@zenith-cert/shared';

interface ExecutionHistoryTableProps {
  history: ExamAttempt[];
}

export const ExecutionHistoryTable: React.FC<ExecutionHistoryTableProps> = ({ history }) => {
  const [modeFilter, setModeFilter] = useState<'all' | 'official' | 'study' | 'full'>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'score-desc' | 'score-asc'>('date-desc');

  const filteredAndSorted = useMemo(() => {
    let list = [...history];

    if (modeFilter !== 'all') {
      list = list.filter((item) => item.mode === modeFilter);
    }

    list.sort((a, b) => {
      if (sortBy === 'score-desc') {
        return (b.scorePercentage || 0) - (a.scorePercentage || 0);
      }
      if (sortBy === 'score-asc') {
        return (a.scorePercentage || 0) - (b.scorePercentage || 0);
      }
      // default: date-desc
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });

    return list;
  }, [history, modeFilter, sortBy]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    } catch {
      return dateStr;
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds && seconds !== 0) return '—';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  const getModeLabel = (mode?: string) => {
    switch (mode) {
      case 'official':
        return 'Simulado Oficial';
      case 'study':
        return 'Modo Prática';
      case 'full':
        return 'Banco Completo';
      default:
        return 'Simulado';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary block mb-1">
            HISTÓRICO DE EXECUÇÕES
          </span>
          <p className="font-sans text-xs text-text-secondary">
            Registro consolidado de sessões finalizadas com pontuação e duração.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrar por modo de exame"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as any)}
            className="p-1.5 px-2 font-mono text-xs bg-surface border border-border rounded-card cursor-pointer outline-none text-text-primary"
          >
            <option value="all">Todos os Modos</option>
            <option value="official">Modo Oficial</option>
            <option value="study">Modo Prática</option>
            <option value="full">Banco Completo</option>
          </select>

          <select
            aria-label="Ordenar histórico"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="p-1.5 px-2 font-mono text-xs bg-surface border border-border rounded-card cursor-pointer outline-none text-text-primary"
          >
            <option value="date-desc">Mais Recentes</option>
            <option value="score-desc">Maior Nota</option>
            <option value="score-asc">Menor Nota</option>
          </select>
        </div>
      </div>

      {/* History Items */}
      {filteredAndSorted.length === 0 ? (
        <div className="p-8 bg-surface border border-border rounded-card text-center">
          <span className="font-mono text-xs text-text-tertiary">
            Nenhuma sessão encontrada para os filtros selecionados.
          </span>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-secondary/50 font-mono text-[11px] text-text-tertiary">
                  <th className="p-3.5 pl-4 font-semibold uppercase">Data & Hora</th>
                  <th className="p-3.5 font-semibold uppercase">Exame & Modo</th>
                  <th className="p-3.5 font-semibold uppercase">Desempenho</th>
                  <th className="p-3.5 font-semibold uppercase">Resultado</th>
                  <th className="p-3.5 font-semibold uppercase">Volume</th>
                  <th className="p-3.5 pr-4 font-semibold uppercase">Duração</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-text-primary">
                {filteredAndSorted.map((attempt, idx) => {
                  const isPassed = attempt.passed;
                  return (
                    <tr
                      key={attempt.id || idx}
                      className="hover:bg-surface-secondary/40 transition-colors"
                    >
                      <td className="p-3.5 pl-4 font-mono text-xs text-text-secondary whitespace-nowrap">
                        {formatDate(attempt.createdAt)}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-text-primary">
                            {attempt.certification || 'DP-900'}
                          </span>
                          <span className="font-mono text-[10px] text-text-secondary bg-surface-secondary border border-border px-1.5 py-0.5 rounded">
                            {getModeLabel(attempt.mode)}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-mono tabular-nums">
                        <div className="flex items-baseline gap-1.5">
                          <strong className="text-sm text-text-primary">
                            {attempt.scorePercentage}%
                          </strong>
                          <span className="text-[11px] text-text-tertiary">
                            ({attempt.scaledScore} pts)
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 border rounded-badge uppercase ${
                            isPassed
                              ? 'bg-correct-tint text-correct-text border-correct-text'
                              : 'bg-incorrect-tint text-incorrect-text border-incorrect-text'
                          }`}
                        >
                          {isPassed ? 'APROVADO' : 'NÃO APROVADO'}
                        </span>
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-mono text-text-secondary tabular-nums">
                        {attempt.correctCount} / {attempt.totalQuestions} questões
                      </td>
                      <td className="p-3.5 pr-4 whitespace-nowrap font-mono text-text-secondary tabular-nums">
                        {formatDuration(attempt.timeSpentSeconds)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
