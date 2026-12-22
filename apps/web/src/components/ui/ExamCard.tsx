import React from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';
import { CertificationBadge } from '../common/CertificationBadge';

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
        className="bg-surface border border-outline rounded-card px-5 py-3.5 opacity-80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 select-none cursor-default"
      >
        <div className="flex items-center gap-3 min-w-0 flex-wrap">
          <CertificationBadge code={exam.badge || exam.id} size="sm" className="opacity-60" />
          <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-outline rounded-badge text-text-secondary shrink-0">
            {exam.badge}
          </span>
          <span className="font-display text-sm font-semibold text-text-primary">
            {exam.title}
          </span>
          <span className="hidden sm:inline text-outline-strong" aria-hidden="true">·</span>
          <span className="font-sans text-xs text-text-secondary truncate">
            {exam.description}
          </span>
        </div>
        <span className="font-sans text-xs font-medium text-text-secondary shrink-0">
          Em breve
        </span>
      </div>
    );
  }

  // Active Exam Card — Stitch editorial flat card
  const { total } = computeExamTopicCounts(questions, exam);
  const questionCount = total > 0 ? total : exam.officialConfig.questionCount;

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
      className="group bg-surface border border-outline rounded-card p-6 flex flex-col justify-between gap-6 hover:bg-surface-subtle transition-colors duration-150 h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
      aria-label={`Selecionar simulado ${exam.title} (${exam.badge})`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[20px] leading-[28px] font-semibold tracking-tight text-text-primary">
            {exam.badge}
          </span>
          <CertificationBadge code={exam.badge || exam.id} size="md" className="w-12 h-12" />
        </div>
        <h2 className="font-display text-base leading-6 font-semibold text-text-secondary w-full">
          {exam.title}
        </h2>
      </div>

      <div className="pt-4 border-t border-outline flex items-center justify-between gap-3">
        <span className="font-sans text-sm text-text-secondary tabular-nums">
          {questionCount} questões
        </span>

        <span className="inline-flex items-center gap-1 font-sans text-sm font-semibold text-primary-text group-hover:text-primary-hover shrink-0">
          <span className="underline underline-offset-4">Iniciar</span>
          <span aria-hidden="true" className="no-underline transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </div>
  );
};
