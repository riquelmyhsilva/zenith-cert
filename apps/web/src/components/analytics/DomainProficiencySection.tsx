import React from 'react';
import type { DomainProficiency, CriticalGap } from '@zenith-cert/shared';

interface DomainProficiencySectionProps {
  domains: DomainProficiency[];
  criticalGaps: CriticalGap[];
  onPracticeDomain?: (topicKey: string) => void;
}

export const DomainProficiencySection: React.FC<DomainProficiencySectionProps> = ({
  domains,
  criticalGaps,
  onPracticeDomain,
}) => {
  return (
    <div className="flex flex-col gap-6">
      {/* Critical Gaps Diagnostic Box (if any gaps exist) */}
      {criticalGaps.length > 0 && (
        <div
          data-testid="critical-gaps-card"
          className="bg-surface border-2 border-incorrect-text/40 rounded-card p-5 md:p-6 shadow-sm flex flex-col gap-3"
        >
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-incorrect-text inline-block animate-pulse" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-incorrect-text">
              DIAGNÓSTICO DE TÓPICOS CRÍTICOS (LACUNAS DE CONHECIMENTO)
            </span>
          </div>

          <p className="font-sans text-sm text-text-secondary leading-relaxed">
            Identificamos <strong>{criticalGaps.length} {criticalGaps.length === 1 ? 'domínio' : 'domínios'}</strong> com aproveitamento inferior à linha de corte oficial (70%). Recomendamos priorizar a resolução de questões nestes temas para assegurar sua aprovação:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            {criticalGaps.map((gap) => (
              <div
                key={gap.topicKey}
                className="p-3.5 bg-surface-secondary border border-border rounded-card flex items-center justify-between gap-3"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-sans text-xs font-semibold text-text-primary truncate">
                    {gap.topicName}
                  </span>
                  <span className="font-mono text-[11px] text-incorrect-text font-medium">
                    {gap.accuracyPercentage}% de acerto ({gap.correctCount}/{gap.totalQuestions})
                  </span>
                </div>

                {onPracticeDomain && (
                  <button
                    type="button"
                    onClick={() => onPracticeDomain(gap.topicKey)}
                    className="flex-shrink-0 px-3 py-1.5 font-sans text-xs font-medium bg-text-primary text-bg rounded-card hover:opacity-90 transition-opacity"
                  >
                    Praticar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Granular Domain Proficiency List */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
            ANÁLISE GRANULAR POR DOMÍNIO DE CONHECIMENTO
          </span>
          <span className="font-mono text-[11px] text-text-secondary">
            4 DOMÍNIOS OFICIAIS DP-900
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {domains.map((domain) => {
            const isCritical = domain.status === 'critical';
            const isMastered = domain.status === 'mastered';

            let badgeStyle = 'bg-surface-secondary text-text-secondary border-border';
            let badgeText = 'Adequado (70%-89%)';
            let barColor = 'bg-text-primary';

            if (isCritical) {
              badgeStyle = 'bg-incorrect-tint text-incorrect-text border-incorrect-text';
              badgeText = 'Crítico (< 70%)';
              barColor = 'bg-incorrect-text';
            } else if (isMastered) {
              badgeStyle = 'bg-correct-tint text-correct-text border-correct-text';
              badgeText = 'Dominado (≥ 90%)';
              barColor = 'bg-correct-text';
            }

            return (
              <div
                key={domain.topicKey}
                data-testid={`domain-card-${domain.topicKey}`}
                className="bg-surface border border-border rounded-card p-4 md:p-5 flex flex-col gap-3 hover:border-border-strong transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h3 className="font-sans text-sm font-semibold text-text-primary">
                      {domain.topicName}
                    </h3>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 border rounded-badge uppercase ${badgeStyle}`}
                    >
                      {badgeText}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 font-mono text-xs text-text-secondary tabular-nums">
                    <span title="Acertos e Total">
                      Acertos: <strong className="text-text-primary font-semibold">{domain.correctCount}</strong> / {domain.totalQuestions}
                    </span>
                    <span className="font-bold text-text-primary text-sm">
                      {domain.accuracyPercentage}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} transition-all duration-150`}
                    style={{ width: `${domain.accuracyPercentage}%` }}
                  />
                </div>

                {/* Details and CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <span className="font-sans text-xs text-text-secondary leading-snug">
                    {domain.recommendation}
                  </span>

                  {onPracticeDomain && (
                    <button
                      type="button"
                      onClick={() => onPracticeDomain(domain.topicKey)}
                      className="self-start sm:self-auto px-3 py-1 font-sans text-xs font-medium border border-border rounded-card text-text-primary hover:bg-surface-secondary transition-colors"
                    >
                      Praticar Domínio →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
