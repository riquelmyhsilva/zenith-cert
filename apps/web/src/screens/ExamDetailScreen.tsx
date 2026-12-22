import React, { useState, useMemo } from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  type QuestionHistoryMap,
  computeExamTopicCounts,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';
import { computeCertificationCoverage } from '../lib/questionHistoryService';
import { AppHeader } from '../components/layout/AppHeader';
import { DebugExamSetup } from '../components/ui/DebugExamSetup';
import { CustomExamModal } from '../components/ui/CustomExamModal';
import { CertificationBadge } from '../components/common/CertificationBadge';
import { getScoreTextClass } from '../lib/scoreColor';

export interface ExamDetailScreenProps {
  exam: ExamDefinition;
  questions?: Question[];
  activeSession?: ActiveExamSession | null;
  onResumeExam?: () => void;
  onDiscardSession?: () => void;
  onStartExam: (config: ExamConfig) => void;
  onReturnHub: () => void;
  onOpenAnalytics?: (examId?: string) => void;
  onOpenReview?: (examId?: string) => void;
  isAdmin?: boolean;
  onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
  questionHistory?: QuestionHistoryMap;
  onClearQuestionHistory?: (certification: string) => Promise<void> | void;
}

function formatPlural(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatProviderName(raw?: string): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({
  exam,
  questions = [],
  activeSession,
  onResumeExam,
  onDiscardSession,
  onStartExam,
  onReturnHub,
  onOpenAnalytics,
  onOpenReview,
  isAdmin = false,
  onStartDebugExam,
  questionHistory = {},
  onClearQuestionHistory,
}) => {
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [onlyValidated, setOnlyValidated] = useState<boolean>(false);

  const officialQuestionCount = exam.officialConfig?.questionCount || 40;
  const officialTimeLimit = exam.officialConfig?.timeLimitMinutes || 60;

  // Compute question counts
  const { total: availableTotal, byTopic } = useMemo(
    () => computeExamTopicCounts(questions, exam),
    [questions, exam]
  );

  // Filter exam questions for admin debug setup and custom modal
  const examQuestions = useMemo(
    () => questions.filter((q) => (q.certification || '').trim().toUpperCase() === exam.id.trim().toUpperCase()),
    [questions, exam]
  );

  // Question bank coverage metrics
  const coverage = useMemo(() => {
    return computeCertificationCoverage(examQuestions, questionHistory, exam);
  }, [examQuestions, questionHistory, exam]);

  const handleResetHistory = async () => {
    if (
      window.confirm(
        `Deseja reiniciar o histórico de questões respondidas para o exame ${exam.badge || exam.id}? Todas as questões voltarão a ser tratadas como inéditas.`
      )
    ) {
      if (onClearQuestionHistory) {
        await onClearQuestionHistory(exam.id);
      }
    }
  };

  // Active session check for this specific exam
  const hasActiveSession = Boolean(
    activeSession &&
    (activeSession.config?.certification || '').trim().toUpperCase() === exam.id.trim().toUpperCase()
  );

  const answeredCount = hasActiveSession && activeSession
    ? Object.keys(activeSession.userAnswers || {}).length
    : 0;
  const sessionTotal = hasActiveSession && activeSession
    ? activeSession.questions.length
    : 0;
  const sessionPercent = sessionTotal > 0
    ? Math.round((answeredCount / sessionTotal) * 100)
    : 0;
  const sessionFlagged = hasActiveSession && activeSession
    ? (activeSession.flaggedIndices?.length || 0)
    : 0;
  const sessionModeLabel = activeSession?.config?.mode === 'study' ? 'Modo treino' : 'Simulado real';
  const sessionMinutes = Math.floor(Math.max(0, activeSession?.timeSpent || 0) / 60);
  const sessionSeconds = Math.max(0, activeSession?.timeSpent || 0) % 60;
  const sessionFormattedTime = `${String(sessionMinutes).padStart(2, '0')}:${String(sessionSeconds).padStart(2, '0')}`;

  const handleStartOfficial = () => {
    onStartExam({
      mode: 'official',
      timeLimitMinutes: officialTimeLimit,
      count: officialQuestionCount,
      certification: exam.id,
      ...(onlyValidated ? { onlyValidated: true } : {}),
    });
  };

  const handleStartStudy = () => {
    onStartExam({
      mode: 'study',
      timeLimitMinutes: 0,
      count: officialQuestionCount,
      certification: exam.id,
      ...(onlyValidated ? { onlyValidated: true } : {}),
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface text-text-primary">
      <AppHeader
        currentTab="simulados"
        onNavigateSimulados={onReturnHub}
        onNavigateRevisao={() => (onOpenReview ? onOpenReview(exam.id) : undefined)}
        onNavigateTelemetria={() => (onOpenAnalytics ? onOpenAnalytics(exam.id) : undefined)}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16 flex flex-col gap-6 sm:gap-7">
        {/* 1. Textual back link (no border) */}
        <div>
          <button
            type="button"
            onClick={onReturnHub}
            data-testid="return-to-hub-btn"
            className="font-sans text-sm font-medium text-text-secondary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-sm"
          >
            <span aria-hidden="true">←</span>
            <span>Voltar para Início</span>
          </button>
        </div>

        {/* Active Session Resumption Strip (if paused for this exam) */}
        {hasActiveSession && activeSession && (
          <section
            data-testid="resumption-card"
            aria-label="Sessão em andamento"
            className="bg-surface border border-outline rounded-card px-5 py-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <CertificationBadge code={exam.badge || exam.id} size="md" className="w-10 h-10" />
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm sm:text-base font-semibold text-text-primary">
                    {exam.badge || exam.id}
                  </span>
                  <span className="font-sans text-xs font-medium px-2 py-0.5 bg-warning-container text-warning-text rounded-badge">
                    Pausada
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-sm text-text-secondary mt-1 tabular-nums">
                  <span>{sessionModeLabel}</span>
                  <span className="text-outline-strong" aria-hidden="true">·</span>
                  <span>
                    {answeredCount} de {sessionTotal} {answeredCount === 1 ? 'respondida' : 'respondidas'}
                  </span>
                  <span
                    className="inline-flex w-20 sm:w-24 h-1 rounded-full bg-outline overflow-hidden align-middle"
                    role="progressbar"
                    aria-valuenow={sessionPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progresso da sessão pausada"
                  >
                    <span
                      className="h-full bg-primary-text transition-[width] duration-200"
                      style={{ width: `${sessionPercent}%` }}
                    />
                  </span>
                  <span className="text-outline-strong" aria-hidden="true">·</span>
                  <span>{sessionFormattedTime}</span>
                  {sessionFlagged > 0 && (
                    <>
                      <span className="text-outline-strong" aria-hidden="true">·</span>
                      <span className="text-warning-text">
                        {formatPlural(sessionFlagged, 'marcada', 'marcadas')}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onDiscardSession}
                data-testid="discard-session-btn"
                className="px-2.5 py-2 font-sans text-sm font-medium text-text-secondary bg-transparent hover:text-error rounded-card transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={onResumeExam}
                data-testid="resume-exam-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-card bg-primary text-on-primary font-sans text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text whitespace-nowrap"
              >
                <span>Retomar</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}

        {/* 2. Certification Header */}
        <section className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-sans text-sm">
              <span className="font-mono font-semibold text-text-primary">{exam.badge}</span>
              <span className="text-outline-strong" aria-hidden="true">·</span>
              <span className="text-text-secondary">{formatProviderName(exam.provider)}</span>
              {exam.status === 'coming_soon' && (
                <span className="text-xs font-medium px-2 py-0.5 bg-surface text-text-secondary border border-outline rounded-badge">
                  Em breve
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-text-primary tracking-[-0.02em] leading-tight">
              {exam.title}
            </h1>

            <p className="font-sans text-sm sm:text-[15px] text-text-secondary max-w-[680px] leading-relaxed text-pretty">
              {exam.description}
            </p>
          </div>

          <CertificationBadge code={exam.badge || exam.id} size="hero" />
        </section>

        {/* 3. Single Horizontal Metrics Strip */}
        <section
          aria-label="Métricas da certificação"
          className="bg-surface border border-outline rounded-card grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-outline overflow-hidden"
        >
          <div className="px-5 py-4 flex flex-col gap-0.5">
            <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
              {officialQuestionCount}
            </span>
            <span className="font-sans text-xs text-text-secondary">
              Questões oficiais
            </span>
          </div>

          <div className="px-5 py-4 flex flex-col gap-0.5">
            <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
              {officialTimeLimit} min
            </span>
            <span className="font-sans text-xs text-text-secondary">
              Tempo do exame
            </span>
          </div>

          <div className="px-5 py-4 flex flex-col gap-0.5">
            <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
              {availableTotal}
            </span>
            <span className="font-sans text-xs text-text-secondary">
              Banco disponível
            </span>
          </div>

          <div className="px-5 py-4 flex flex-col gap-0.5">
            <span className={`font-display text-2xl font-semibold tabular-nums ${getScoreTextClass(70)}`}>
              700/1000
            </span>
            <span className="font-sans text-xs text-text-secondary">
              Pontuação de corte
            </span>
          </div>
        </section>

        {/* 4. Execution Modes (3 equal-height cards, Personalizado opens modal) */}
        {exam.status === 'active' ? (
          <section className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Modos de execução
              </h2>

              <label
                htmlFor="global-only-validated-toggle"
                className="inline-flex items-center gap-2 cursor-pointer select-none font-sans text-xs sm:text-sm text-text-secondary hover:text-text-primary transition-colors"
              >
                <input
                  type="checkbox"
                  id="global-only-validated-toggle"
                  data-testid="filter-only-validated-toggle"
                  checked={onlyValidated}
                  onChange={(e) => setOnlyValidated(e.target.checked)}
                  className="rounded border-outline-strong text-primary outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text cursor-pointer"
                />
                <span>Apenas questões validadas</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {/* Card 1 — Simulado real */}
              <div className="bg-surface border border-outline rounded-card p-6 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      Simulado real
                    </h3>
                    <span className="font-sans text-xs text-text-secondary tabular-nums shrink-0">
                      {officialTimeLimit} min
                    </span>
                  </div>

                  <p className="font-sans text-sm text-text-secondary leading-relaxed">
                    Experiência fiel ao exame oficial com tempo cronometrado e nota ao final.
                  </p>

                  <ul className="font-sans text-sm text-text-secondary space-y-1.5 pt-1 tabular-nums">
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>{officialQuestionCount} questões ponderadas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Cronômetro oficial de {officialTimeLimit} min</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Gabarito apenas ao finalizar</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="start-official-mode-btn"
                  onClick={handleStartOfficial}
                  className={
                    hasActiveSession
                      ? 'w-full py-2.5 px-4 bg-surface border border-outline-strong text-text-primary font-sans text-sm font-semibold rounded-card hover:bg-surface-subtle transition-colors cursor-pointer text-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text'
                      : 'w-full py-2.5 px-4 bg-primary text-on-primary font-sans text-sm font-semibold rounded-card hover:bg-primary-hover transition-colors cursor-pointer text-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text'
                  }
                >
                  Iniciar simulado real
                </button>
              </div>

              {/* Card 2 — Modo treino */}
              <div className="bg-surface border border-outline rounded-card p-6 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      Modo treino
                    </h3>
                    <span className="font-sans text-xs text-text-secondary shrink-0">
                      Sem tempo
                    </span>
                  </div>

                  <p className="font-sans text-sm text-text-secondary leading-relaxed">
                    Pratique no seu ritmo com correção e justificativa após cada resposta.
                  </p>

                  <ul className="font-sans text-sm text-text-secondary space-y-1.5 pt-1">
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Feedback e gabarito imediato</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Explicações detalhadas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Sem limite de tempo rígido</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="start-study-mode-btn"
                  onClick={handleStartStudy}
                  className="w-full py-2.5 px-4 bg-surface border border-outline-strong text-text-primary font-sans text-sm font-semibold rounded-card hover:bg-surface-subtle transition-colors cursor-pointer text-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
                >
                  Iniciar modo treino
                </button>
              </div>

              {/* Card 3 — Personalizado (opens CustomExamModal) */}
              <div className="bg-surface border border-outline rounded-card p-6 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      Personalizado
                    </h3>
                    <span className="font-sans text-xs text-text-secondary shrink-0">
                      Filtro livre
                    </span>
                  </div>

                  <p className="font-sans text-sm text-text-secondary leading-relaxed">
                    Monte um simulado sob medida filtrando domínio, volume e formato de correção.
                  </p>

                  <ul className="font-sans text-sm text-text-secondary space-y-1.5 pt-1">
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Escolha de domínio específico</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Volume flexível de questões</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-text-secondary shrink-0" aria-hidden="true" />
                      <span>Feedback imediato ou final</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="start-custom-mode-btn"
                  onClick={() => setIsCustomModalOpen(true)}
                  className="w-full py-2.5 px-4 bg-surface border border-outline-strong text-text-primary font-sans text-sm font-semibold rounded-card hover:bg-surface-subtle transition-colors cursor-pointer text-center inline-flex items-center justify-center gap-1.5 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
                >
                  <span>Configurar</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="p-8 bg-surface border border-outline rounded-card text-center">
            <span className="font-display text-base font-semibold text-text-primary block mb-2">
              Certificação em preparação
            </span>
            <p className="font-sans text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
              O banco de questões e simulados estruturados para esta certificação estão em elaboração. Em breve estará disponível.
            </p>
          </div>
        )}

        {/* 5. Compact Question Bank Coverage Card */}
        {exam.status === 'active' && availableTotal > 0 && (
          <section className="bg-surface border border-outline rounded-card px-5 py-4 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-text-primary">
                Cobertura do banco
              </h2>

              {coverage.totalAnswered > 0 && onClearQuestionHistory && (
                <button
                  type="button"
                  onClick={handleResetHistory}
                  data-testid="reset-question-history-btn"
                  className="font-sans text-xs font-medium text-text-secondary hover:text-error transition-colors cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-sm"
                  title="Reiniciar contadores de repetição para esta certificação"
                >
                  Reiniciar ciclo de questões
                </button>
              )}
            </div>

            <div className="h-1 w-full bg-outline rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-text transition-[width] duration-200"
                style={{ width: `${coverage.coveragePercentage}%` }}
              />
            </div>

            <p className="font-sans text-sm text-text-secondary tabular-nums">
              {coverage.totalAnswered} de {coverage.totalQuestions} {coverage.totalAnswered === 1 ? 'respondida' : 'respondidas'} ({coverage.coveragePercentage}%) · {formatPlural(coverage.totalUnseen, 'inédita disponível', 'inéditas disponíveis')}
            </p>
          </section>
        )}

        {/* 6. Official Domains (single card with horizontal dividers) */}
        {exam.topics.length > 0 && (
          <section className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Domínios oficiais
              </h2>
              <span className="font-sans text-sm text-text-secondary tabular-nums">
                {formatPlural(exam.topics.length, 'domínio avaliado', 'domínios avaliados')}
              </span>
            </div>

            <div className="bg-surface border border-outline rounded-card divide-y divide-outline overflow-hidden">
              {exam.topics.map((t) => {
                const count = byTopic[t.id] ?? 0;
                const bankPercent = availableTotal > 0 ? Math.round((count / availableTotal) * 100) : Math.round(t.officialWeight * 100);
                const topicCov = coverage.byTopic[t.id];
                const answeredInTopic = topicCov?.answered ?? 0;
                const answeredPercent = count > 0 ? Math.round((answeredInTopic / count) * 100) : 0;

                return (
                  <div key={t.id} className="px-5 py-4 flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-display text-sm sm:text-base font-semibold text-text-primary">
                        {t.label}
                      </span>
                      <span className="font-sans text-xs sm:text-sm text-text-secondary tabular-nums shrink-0">
                        {bankPercent}% do banco
                      </span>
                    </div>

                    <div className="h-1 w-full bg-outline rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-text transition-[width] duration-200"
                        style={{ width: `${answeredPercent}%` }}
                      />
                    </div>

                    <span className="font-sans text-xs sm:text-sm text-text-secondary tabular-nums">
                      {formatPlural(count, 'questão', 'questões')} · {answeredInTopic} {answeredInTopic === 1 ? 'respondida' : 'respondidas'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. Discreet Admin Debug Footer */}
        {isAdmin && (
          <footer className="pt-4 border-t border-outline">
            <div className="bg-surface border border-outline rounded-card px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-sans text-xs font-semibold text-text-primary">
                  Debug técnico (Admin)
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Teste tipos de questão e consistência de gabaritos.
                </span>
              </div>
              <button
                type="button"
                data-testid="start-debug-exam-btn"
                onClick={() => setIsDebugModalOpen(true)}
                className="px-3 py-1.5 rounded-card border border-outline-strong bg-surface text-text-primary font-sans text-xs font-medium hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap shrink-0 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                Abrir simulado de debug
              </button>
            </div>
          </footer>
        )}
      </main>

      {/* Custom Exam Configuration Modal */}
      <CustomExamModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        exam={exam}
        questions={examQuestions}
        onSubmit={(config) => {
          onStartExam({
            mode: config.mode,
            timeLimitMinutes: config.mode === 'official' ? officialTimeLimit : 0,
            certification: exam.id,
            topic: config.topic === 'all' ? null : config.topic,
            count: config.count,
            ...(config.onlyValidated || onlyValidated ? { onlyValidated: true } : {}),
            ...(config.avoidRepeats === false ? { avoidRepeats: false } : {}),
          });
        }}
      />

      {/* Admin Debug Exam Setup Modal */}
      {isAdmin && isDebugModalOpen && (
        <DebugExamSetup
          isOpen={isDebugModalOpen}
          onClose={() => setIsDebugModalOpen(false)}
          allQuestions={questions && questions.length > 0 ? questions : examQuestions}
          initialCertification={exam.id}
          onStartExam={(selectedQuestions, config) => {
            setIsDebugModalOpen(false);
            if (onStartDebugExam) {
              onStartDebugExam(selectedQuestions, {
                ...config,
                certification: config.certification || exam.id,
              });
            } else {
              onStartExam({
                ...config,
                certification: config.certification || exam.id,
              });
            }
          }}
        />
      )}
    </div>
  );
};
