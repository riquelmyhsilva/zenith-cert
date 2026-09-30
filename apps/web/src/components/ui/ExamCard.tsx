import React from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';

export interface ExamCardProps {
  exam: ExamDefinition;
  questions?: Question[];
  onSelectExam?: (exam: ExamDefinition) => void;
  // Optional legacy props maintained for compatibility
  onStartExam?: (config: ExamConfig) => void;
  onCustomize?: (exam: ExamDefinition) => void;
  isAdmin?: boolean;
  onOpenDebug?: (exam: ExamDefinition) => void;
}

export const ExamCard: React.FC<ExamCardProps> = ({
  exam,
  questions = [],
  onSelectExam,
}) => {
  if (exam.status === 'coming_soon') {
    return (
      <div
        data-testid={`exam-card-${exam.id.toLowerCase()}`}
        className="bg-surface-secondary border border-border rounded-card p-6 opacity-70 flex flex-col justify-between select-none cursor-default"
      >
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-border rounded-badge text-text-secondary">
              {exam.badge}
            </span>
            <span className="font-mono text-[10px] text-text-tertiary uppercase tracking-wider">
              {exam.provider}
            </span>
          </div>
          <h3 className="font-sans text-base font-semibold text-text-primary mb-2">
            {exam.title}
          </h3>
          <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
            {exam.description}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-dashed border-border flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-text-tertiary uppercase tracking-wider">
            EM PREPARAÇÃO
          </span>
          <span className="font-sans text-xs text-text-tertiary">
            Em breve
          </span>
        </div>
      </div>
    );
  }

  // Active Exam Card
  const { total, byTopic } = computeExamTopicCounts(questions, exam);
  const questionCount = exam.officialConfig.questionCount;
  const timeLimit = exam.officialConfig.timeLimitMinutes;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectExam?.(exam);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid={`exam-card-${exam.id.toLowerCase()}`}
      onClick={() => onSelectExam?.(exam)}
      onKeyDown={handleKeyDown}
      className="group bg-surface border border-border rounded-card p-6 flex flex-col hover:border-border-strong hover:shadow-md transition-all h-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-text-primary/20"
      aria-label={`Selecionar simulado ${exam.title} (${exam.badge})`}
    >
      {/* Header: Badge, Provider, Status */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold px-2.5 py-1 bg-surface-secondary border border-border rounded-badge text-text-primary group-hover:border-border-strong transition-colors">
            {exam.badge}
          </span>
          <span className="font-mono text-[11px] text-text-tertiary uppercase tracking-wider">
            {exam.provider}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          ATIVO
        </span>
      </div>

      {/* Title */}
      <h2 className="font-sans text-lg font-semibold text-text-primary group-hover:text-primary transition-colors mb-2">
        {exam.title}
      </h2>

      {/* Description */}
      <p className="font-sans text-sm text-text-secondary leading-relaxed mb-4 flex-1 line-clamp-3">
        {exam.description}
      </p>

      {/* Topic Breakdown Chips */}
      {exam.topics.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 p-3 bg-surface-secondary rounded-card font-sans text-xs text-text-secondary">
          {exam.topics.map((t) => {
            const count = byTopic[t.id] ?? 0;
            return (
              <div key={t.id} className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-semibold bg-surface border border-border px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                  {count}
                </span>
                <span className="truncate" title={t.label}>
                  {t.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Metric Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-4 pt-3 border-t border-border/50 text-text-secondary text-xs">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          {timeLimit} min
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          {questionCount}Q oficial
        </span>
        {total > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
            {total}Q no banco
          </span>
        )}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          {exam.topics.length} domínios
        </span>
      </div>

      {/* Action Prompt (Interactive Card Indicator) */}
      <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-xs text-text-tertiary group-hover:text-text-primary transition-colors">
        <span className="font-sans font-medium">Configurar simulado</span>
        <span className="font-mono text-sm group-hover:translate-x-1 transition-transform">→</span>
      </div>
    </div>
  );
};
