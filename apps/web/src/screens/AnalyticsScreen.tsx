import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { useAnalytics } from '../hooks/useAnalytics';
import { AppHeader } from '../components/layout/AppHeader';
import { GlobalMetricsGrid } from '../components/analytics/GlobalMetricsGrid';
import { DomainProficiencySection } from '../components/analytics/DomainProficiencySection';
import { ExecutionHistoryTable } from '../components/analytics/ExecutionHistoryTable';
import {
  type ExamDefinition,
  getExamDefinition,
  EXAMS_REGISTRY,
} from '@zenith-cert/shared';

const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

interface AnalyticsScreenProps {
  onReturnHub: () => void;
  onReturnExam?: () => void;
  onOpenReview?: (examId?: string) => void;
  onStartDomainPractice?: (topicKey: string) => void;
  onStartExam?: () => void;
  selectedExam?: ExamDefinition | null;
  onSelectExam?: (exam: ExamDefinition | null) => void;
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({
  onReturnHub,
  onReturnExam,
  onOpenReview,
  onStartDomainPractice,
  onStartExam,
  selectedExam,
  onSelectExam,
}) => {
  const { user } = useAuth();
  const { report, loading, error, refetch } = useAnalytics(
    user?.uid,
    selectedExam?.id
  );

  const activeBadge = selectedExam
    ? `${selectedExam.badge || selectedExam.id} ${selectedExam.provider || ''}`.trim()
    : 'TODAS AS CERTIFICAÇÕES';

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top Header */}
      <AppHeader
        currentTab="telemetria"
        onNavigateSimulados={selectedExam && onReturnExam ? onReturnExam : onReturnHub}
        onNavigateRevisao={() => onOpenReview?.(selectedExam?.id)}
      />

      {/* Main Analytics Content */}
      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-20">
        {/* Return to Exam Navigation if exam-scoped */}
        {onReturnExam && selectedExam && (
          <div className="mb-6">
            <button
              type="button"
              onClick={onReturnExam}
              data-testid="return-to-exam-btn"
              className="font-mono text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer py-1.5 px-3 bg-surface border border-border rounded-card hover:bg-surface-secondary"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>Voltar para {selectedExam.badge || selectedExam.id}</span>
            </button>
          </div>
        )}

        {/* Banner & Header */}
        <div className="border-b border-border pb-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-text-tertiary">
                {selectedExam ? 'PAINEL ANALÍTICO DEDICADO' : 'PAINEL ANALÍTICO CONSOLIDADO'}
              </span>
              <span
                data-testid="analytics-scope-badge"
                className="font-mono text-[10px] font-semibold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary uppercase"
              >
                {activeBadge}
              </span>
            </div>
            <h1 className="font-sans text-2xl md:text-3xl font-semibold text-text-primary mb-2">
              Telemetria & Métricas de Desempenho
            </h1>
            <p className="font-sans text-sm text-text-secondary max-w-[680px] leading-relaxed">
              {selectedExam
                ? `Métricas consolidadas, histórico e diagnóstico granular exclusivamente para a certificação ${selectedExam.badge || selectedExam.id}.`
                : 'Agregação contínua de volume, acurácia global e diagnóstico granular por domínio a partir de sessões submetidas.'}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {onSelectExam && (
              <select
                aria-label="Filtrar por certificação"
                data-testid="analytics-cert-select"
                value={selectedExam?.id || 'all'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'all') {
                    onSelectExam(null);
                  } else {
                    const found = getExamDefinition(val);
                    if (found) onSelectExam(found);
                  }
                }}
                className="px-2.5 py-1.5 font-mono text-xs bg-surface border border-border rounded-card cursor-pointer outline-none text-text-primary"
              >
                <option value="all">Todas as Certificações</option>
                {EXAMS_REGISTRY.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.badge || e.id}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => refetch()}
              className="px-3 py-1.5 font-sans text-xs text-text-secondary border border-border rounded-card hover:bg-surface-secondary hover:text-text-primary transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Atualizar dados analíticos"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>Recalcular</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="p-12 flex flex-col items-center justify-center gap-3 bg-surface border border-border rounded-card">
            <div className="w-6 h-6 border-2 border-text-primary border-t-transparent rounded-full animate-spin" />
            <span className="font-mono text-xs text-text-tertiary">
              PROCESSANDO TELEMETRIA E HISTÓRICO DE EXAMES...
            </span>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-6 bg-surface border border-incorrect-text rounded-card text-center flex flex-col items-center gap-3">
            <span className="font-sans text-sm text-incorrect-text">{error}</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 font-sans text-xs bg-text-primary text-bg rounded-card"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Empty State (No Attempts Submitted Yet) */}
        {!loading && !error && !report.hasData && (
          <div
            data-testid="analytics-empty-state"
            className="p-10 md:p-12 bg-surface border border-border rounded-card text-center flex flex-col items-center max-w-[620px] mx-auto gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-surface-secondary border border-border flex items-center justify-center">
              <svg className="w-6 h-6 text-text-tertiary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="font-sans text-lg font-semibold text-text-primary">
                {selectedExam
                  ? `Nenhum simulado ${selectedExam.badge || selectedExam.id} finalizado ainda`
                  : 'Nenhum simulado finalizado ainda'}
              </h2>
              <p className="font-sans text-sm text-text-secondary leading-relaxed max-w-[440px]">
                {selectedExam
                  ? `As métricas para ${selectedExam.title} serão geradas automaticamente assim que você submeter seu primeiro simulado desta certificação.`
                  : 'As métricas de volume, acurácia e o diagnóstico granular por domínio serão gerados automaticamente assim que você submeter seu primeiro simulado.'}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onStartExam || onReturnHub}
                data-testid="empty-start-exam-btn"
                className="px-5 py-2.5 bg-text-primary text-bg font-sans text-sm font-semibold rounded-card hover:opacity-90 transition-opacity"
              >
                {selectedExam
                  ? `Iniciar Primeiro Simulado ${selectedExam.badge || selectedExam.id}`
                  : 'Iniciar Primeiro Simulado DP-900'}
              </button>
            </div>
          </div>
        )}

        {/* Populated Analytics Dashboard */}
        {!loading && !error && report.hasData && (
          <div className="flex flex-col gap-10">
            {/* 1. Global KPIs */}
            <GlobalMetricsGrid metrics={report.global} />

            {/* 2. Granular Domain Proficiency & Diagnostic Gaps */}
            <DomainProficiencySection
              domains={report.domains}
              criticalGaps={report.criticalGaps}
              onPracticeDomain={onStartDomainPractice}
            />

            {/* 3. Execution History */}
            <ExecutionHistoryTable history={report.history} />
          </div>
        )}
      </main>
    </div>
  );
};
