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

// Inline SVGs matching Lucide design language (viewBox="0 0 24 24", fill="none", stroke="currentColor", strokeWidth="2", strokeLinecap="round", strokeLinejoin="round")
const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const ShieldCheckIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const BookOpenIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

const SlidersIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

const PlayIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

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

  const defaultCount = exam.officialConfig?.questionCount || 40;
  const officialTimeLimit = exam.officialConfig?.timeLimitMinutes || 60;

  // Custom mode selection state
  const [customTopic, setCustomTopic] = useState<string>('all');
  const [customCount, setCustomCount] = useState<string>(String(defaultCount));
  const [customMode, setCustomMode] = useState<'study' | 'official'>('study');
  const [onlyValidated, setOnlyValidated] = useState<boolean>(false);
  const [customAvoidRepeats, setCustomAvoidRepeats] = useState<boolean>(true);

  // Compute question counts
  const { total: availableTotal, byTopic } = useMemo(
    () => computeExamTopicCounts(questions, exam),
    [questions, exam]
  );

  // Filter exam questions for admin debug setup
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
  const sessionMinutes = Math.floor(Math.max(0, activeSession?.timeSpent || 0) / 60);
  const sessionSeconds = Math.max(0, activeSession?.timeSpent || 0) % 60;
  const sessionFormattedTime = `${String(sessionMinutes).padStart(2, '0')}:${String(sessionSeconds).padStart(2, '0')}`;

  const handleStartOfficial = () => {
    onStartExam({
      mode: 'official',
      timeLimitMinutes: exam.officialConfig.timeLimitMinutes,
      count: exam.officialConfig.questionCount,
      certification: exam.id,
      ...(onlyValidated ? { onlyValidated: true } : {}),
    });
  };

  const handleStartStudy = () => {
    onStartExam({
      mode: 'study',
      timeLimitMinutes: 0,
      count: exam.officialConfig.questionCount,
      certification: exam.id,
      ...(onlyValidated ? { onlyValidated: true } : {}),
    });
  };

  const handleStartCustom = () => {
    const isOfficial = customMode === 'official';
    const parsedCount = customCount === 'all'
      ? (customTopic === 'all' ? availableTotal : (byTopic[customTopic] ?? availableTotal))
      : parseInt(customCount, 10);

    onStartExam({
      mode: customMode,
      timeLimitMinutes: isOfficial ? exam.officialConfig.timeLimitMinutes : 0,
      certification: exam.id,
      topic: customTopic === 'all' ? null : customTopic,
      count: parsedCount,
      ...(onlyValidated ? { onlyValidated: true } : {}),
      ...(customAvoidRepeats === false ? { avoidRepeats: false } : {}),
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg text-text-primary">
      <AppHeader
        currentTab="simulados"
        onNavigateSimulados={onReturnHub}
        onNavigateRevisao={() => (onOpenReview ? onOpenReview(exam.id) : undefined)}
        onNavigateTelemetria={() => (onOpenAnalytics ? onOpenAnalytics(exam.id) : undefined)}
      />

      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-20">
        {/* Navigation & Admin Actions */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onReturnHub}
            data-testid="return-to-hub-btn"
            className="font-mono text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer py-1.5 px-3 bg-surface border border-border rounded-card hover:bg-surface-secondary"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Voltar para Simulados</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsDebugModalOpen(true)}
              data-testid="start-debug-exam-btn"
              className="px-3 py-1.5 font-mono text-xs font-semibold bg-review-tint border border-review-text text-review-text hover:bg-review-text hover:text-bg rounded-card transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>Simulado de Debug (Admin)</span>
            </button>
          )}
        </div>

        {/* Active Session Resumption Card (R4) */}
        {hasActiveSession && activeSession && (
          <div
            data-testid="resumption-card"
            className="bg-surface border-2 border-border-strong rounded-card p-5 md:p-6 mb-8 shadow-sm flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-surface-secondary border border-border-strong rounded-badge text-text-primary uppercase tracking-wider">
                  {activeSession.config.certification || exam.badge || exam.id}
                </span>
                <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
                  {activeSession.config.mode === 'study' ? 'MODO PRÁTICA' : 'MODO SIMULADO'}
                </span>
                <span className="font-mono text-[10px] font-semibold text-review-text px-2 py-0.5 bg-review-tint rounded-badge uppercase tracking-wider">
                  SESSÃO PAUSADA
                </span>
              </div>

              <div className="flex items-center gap-4 font-mono text-xs text-text-secondary tabular-nums">
                <span>
                  Tempo: <strong className="text-text-primary font-semibold">{sessionFormattedTime}</strong>
                </span>
                {sessionFlagged > 0 && (
                  <span>
                    Revisão: <strong className="text-review-text font-semibold">{sessionFlagged}</strong>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center font-mono text-xs text-text-secondary">
                <span>Progresso da tentativa anterior:</span>
                <strong className="text-text-primary tabular-nums">
                  {answeredCount} de {sessionTotal} questões respondidas ({sessionPercent}%)
                </strong>
              </div>
              <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-primary transition-all duration-150"
                  style={{ width: `${sessionPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onResumeExam}
                  data-testid="resume-exam-btn"
                  className="py-2.5 px-5 bg-text-primary text-bg font-sans text-xs sm:text-sm font-semibold rounded-card hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <PlayIcon className="w-4 h-4 text-bg" />
                  <span>Retomar Simulado Pausado</span>
                </button>

                <button
                  type="button"
                  onClick={onDiscardSession}
                  data-testid="discard-session-btn"
                  className="py-2.5 px-3 font-sans text-xs text-text-secondary hover:text-incorrect-text transition-colors cursor-pointer"
                >
                  Descartar sessão
                </button>
              </div>

              <span className="font-sans text-xs text-text-tertiary">
                Sua posição e respostas foram salvas com segurança.
              </span>
            </div>
          </div>
        )}

        {/* Hero Header */}
        <div className="border-b border-border pb-8 mb-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              {exam.provider}
            </span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary uppercase">
              {exam.badge}
            </span>
            {exam.status === 'coming_soon' && (
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 bg-surface-secondary text-text-tertiary border border-border rounded-badge uppercase">
                EM PREPARAÇÃO
              </span>
            )}
          </div>

          <h1 className="font-sans text-2xl md:text-3xl font-bold text-text-primary mb-3">
            {exam.title}
          </h1>

          <p className="font-sans text-sm md:text-base text-text-secondary max-w-[800px] leading-relaxed mb-6">
            {exam.description}
          </p>

          {/* Metadata Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-surface border border-border rounded-card">
            <div className="flex flex-col">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {exam.officialConfig.questionCount}
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Questões Oficiais
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {exam.officialConfig.timeLimitMinutes} min
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Tempo do Exame
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {availableTotal}
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Banco Disponível
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-correct-text tabular-nums">
                700/1000
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Pontuação de Corte
              </span>
            </div>
          </div>
        </div>

        {/* Question Bank Coverage Card */}
        {exam.status === 'active' && availableTotal > 0 && (
          <div className="mb-8 p-4 bg-surface border border-border rounded-card flex flex-col gap-3 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-primary">
                  COBERTURA DO BANCO DE QUESTÕES
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-secondary">
                  {coverage.totalAnswered} de {coverage.totalQuestions} respondidas ({coverage.coveragePercentage}%)
                </span>
              </div>

              {coverage.totalAnswered > 0 && onClearQuestionHistory && (
                <button
                  type="button"
                  onClick={handleResetHistory}
                  data-testid="reset-question-history-btn"
                  className="font-mono text-[11px] text-text-secondary hover:text-incorrect-text transition-colors self-start sm:self-auto cursor-pointer"
                  title="Reiniciar contadores de repetição para esta certificação"
                >
                  Reiniciar ciclo de questões
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-primary transition-all duration-300"
                  style={{ width: `${coverage.coveragePercentage}%` }}
                />
              </div>
              <div className="flex justify-between items-center font-mono text-[11px] text-text-secondary">
                <span>Inéditas disponíveis: {coverage.totalUnseen}</span>
                <span>Respondidas: {coverage.totalAnswered}</span>
              </div>
            </div>
          </div>
        )}

        {/* Official Domains & Topics Breakdown */}
        {exam.topics.length > 0 && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs font-semibold tracking-wider text-text-tertiary uppercase">
                DOMÍNIOS OFICIAIS & DISTRIBUIÇÃO DO EXAME
              </span>
              <span className="font-mono text-xs text-text-tertiary">
                {exam.topics.length} Domínios Avaliados
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {exam.topics.map((t) => {
                const count = byTopic[t.id] ?? 0;
                const weightPercent = Math.round(t.officialWeight * 100);
                const topicCov = coverage.byTopic[t.id];
                return (
                  <div
                    key={t.id}
                    className="p-4 bg-surface border border-border rounded-card hover:border-border-strong transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-sans text-sm font-semibold text-text-primary leading-snug">
                        {t.label}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary shrink-0 tabular-nums">
                        {weightPercent}%
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-2 border-t border-border">
                      <div className="flex justify-between items-center font-mono text-[11px] text-text-secondary">
                        <span>Peso oficial no exame:</span>
                        <strong className="text-text-primary tabular-nums">{count} questões no banco</strong>
                      </div>
                      {topicCov && (
                        <div className="flex justify-between items-center font-mono text-[10px] text-text-tertiary">
                          <span>Inéditas: {topicCov.unseen}</span>
                          <span>Já respondidas: {topicCov.answered}</span>
                        </div>
                      )}
                      <div className="h-1.5 w-full bg-surface-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-text-secondary"
                          style={{ width: `${Math.min(100, weightPercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Execution Modes Selection */}
        {exam.status === 'active' ? (
          <div className="mb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="font-mono text-xs font-semibold tracking-wider text-text-tertiary uppercase">
                MODOS DE EXECUÇÃO DISPONÍVEIS
              </div>

              <label
                htmlFor="global-only-validated-toggle"
                className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-text-secondary hover:text-text-primary py-1.5 px-3 bg-surface border border-border rounded-card hover:border-border-strong transition-colors"
              >
                <input
                  type="checkbox"
                  id="global-only-validated-toggle"
                  data-testid="filter-only-validated-toggle"
                  checked={onlyValidated}
                  onChange={(e) => setOnlyValidated(e.target.checked)}
                  className="rounded border-border text-text-primary focus:ring-text-primary/20 cursor-pointer"
                />
                <span className="font-sans font-medium">Apenas questões validadas ou não marcadas para revisão</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* 1. Modo Simulado Oficial */}
              <div className="bg-surface border-2 border-border-strong rounded-card p-6 flex flex-col justify-between shadow-sm relative">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-text-primary text-bg rounded-badge uppercase tracking-wider">
                      PADRÃO OFICIAL
                    </span>
                    <span className="font-mono text-xs text-text-secondary tabular-nums">
                      {officialTimeLimit} minutos
                    </span>
                  </div>

                  <h3 className="font-sans text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
                    <ShieldCheckIcon className="w-5 h-5 text-text-primary shrink-0" />
                    <span>Modo Simulado Oficial</span>
                  </h3>

                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                    Experiência idêntica ao exame de certificação real. Tempo cronometrado com contagem regressiva, número oficial de questões e gabarito apenas após finalizar.
                  </p>

                  <ul className="font-mono text-xs text-text-secondary space-y-2 mb-6">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-correct-text shrink-0" />
                      <span>{exam.officialConfig.questionCount} questões ponderadas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-correct-text shrink-0" />
                      <span>Cronômetro oficial de {officialTimeLimit} min</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-text-tertiary shrink-0" />
                      <span>Gabarito e score no final</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="start-official-mode-btn"
                  onClick={handleStartOfficial}
                  className="w-full py-2.5 px-4 bg-text-primary text-bg font-sans text-xs font-semibold rounded-card hover:opacity-90 transition-opacity cursor-pointer text-center shadow-sm"
                >
                  Iniciar Modo Oficial ({exam.officialConfig.questionCount}Q)
                </button>
              </div>

              {/* 2. Modo Prática / Estudo */}
              <div className="bg-surface border border-border rounded-card p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-review-tint border border-review-text text-review-text rounded-badge uppercase tracking-wider">
                      ESTUDO GUIADO
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      Sem tempo
                    </span>
                  </div>

                  <h3 className="font-sans text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
                    <BookOpenIcon className="w-5 h-5 text-text-primary shrink-0" />
                    <span>Modo Prática / Estudo</span>
                  </h3>

                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                    Treinamento focado no aprendizado contínuo. Responda no seu ritmo, valide cada alternativa na hora e consulte a fundamentação teórica de cada questão.
                  </p>

                  <ul className="font-mono text-xs text-text-secondary space-y-2 mb-6">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-correct-text shrink-0" />
                      <span>Feedback e gabarito imediato</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-correct-text shrink-0" />
                      <span>Explicações oficiais detalhadas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-correct-text shrink-0" />
                      <span>Sem limite de tempo rígido</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  data-testid="start-study-mode-btn"
                  onClick={handleStartStudy}
                  className="w-full py-2.5 px-4 bg-surface-secondary border border-border-strong text-text-primary font-sans text-xs font-semibold rounded-card hover:bg-text-primary hover:text-bg transition-colors cursor-pointer text-center"
                >
                  Iniciar Modo Prática
                </button>
              </div>

              {/* 3. Modo Personalizado */}
              <div className="bg-surface border border-border rounded-card p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-secondary uppercase tracking-wider">
                      PERSONALIZADO
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      Filtro Livre
                    </span>
                  </div>

                  <h3 className="font-sans text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
                    <SlidersIcon className="w-5 h-5 text-text-primary shrink-0" />
                    <span>Modo Personalizado</span>
                  </h3>

                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                    Configure o escopo desejado: selecione um domínio específico para fechar lacunas de conhecimento e ajuste o volume de questões.
                  </p>

                  {/* Inline Controls */}
                  <div className="space-y-3 mb-6">
                    <div>
                      <label htmlFor="custom-topic-select" className="block font-mono text-[11px] text-text-tertiary mb-1">
                        DOMÍNIO ESPECÍFICO:
                      </label>
                      <select
                        id="custom-topic-select"
                        data-testid="custom-topic-select"
                        value={customTopic}
                        onChange={(e) => setCustomTopic(e.target.value)}
                        className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                      >
                        <option value="all">Todos os Domínios (Equilibrado)</option>
                        {exam.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label} ({byTopic[t.id] ?? 0}Q)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="custom-count-select" className="block font-mono text-[11px] text-text-tertiary mb-1">
                        VOLUME DE QUESTÕES:
                      </label>
                      <select
                        id="custom-count-select"
                        data-testid="custom-count-select"
                        value={customCount}
                        onChange={(e) => setCustomCount(e.target.value)}
                        className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                      >
                        <option value="15">15 Questões (Rápido)</option>
                        <option value="30">30 Questões (Médio)</option>
                        <option value={String(defaultCount)}>{defaultCount} Questões (Padrão Oficial)</option>
                        <option value="all">Todas as Questões do Domínio</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="custom-mode-select" className="block font-mono text-[11px] text-text-tertiary mb-1">
                        FEEDBACK:
                      </label>
                      <select
                        id="custom-mode-select"
                        data-testid="custom-mode-select"
                        value={customMode}
                        onChange={(e) => setCustomMode(e.target.value as 'study' | 'official')}
                        className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                      >
                        <option value="study">Modo Prática (Feedback Imediato)</option>
                        <option value="official">Modo Simulado (Cronometrado)</option>
                      </select>
                    </div>

                    <div className="pt-1">
                      <label
                        htmlFor="custom-only-validated-checkbox"
                        className="flex items-start gap-2.5 p-2.5 bg-surface border border-border rounded-card cursor-pointer select-none hover:border-border-strong transition-colors"
                      >
                        <input
                          type="checkbox"
                          id="custom-only-validated-checkbox"
                          data-testid="custom-only-validated-checkbox"
                          checked={onlyValidated}
                          onChange={(e) => setOnlyValidated(e.target.checked)}
                          className="mt-0.5 rounded border-border text-text-primary focus:ring-text-primary/20 cursor-pointer"
                        />
                        <div className="flex flex-col">
                          <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                            Apenas questões validadas ou não marcadas para revisão
                          </span>
                          <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                            Exclui todas as questões marcadas para revisão (needsReview)
                          </span>
                        </div>
                      </label>
                    </div>

                    <div className="pt-1">
                      <label
                        htmlFor="custom-avoid-repeats-checkbox"
                        className="flex items-start gap-2.5 p-2.5 bg-surface border border-border rounded-card cursor-pointer select-none hover:border-border-strong transition-colors"
                      >
                        <input
                          type="checkbox"
                          id="custom-avoid-repeats-checkbox"
                          data-testid="custom-avoid-repeats-checkbox"
                          checked={customAvoidRepeats}
                          onChange={(e) => setCustomAvoidRepeats(e.target.checked)}
                          className="mt-0.5 rounded border-border text-text-primary focus:ring-text-primary/20 cursor-pointer"
                        />
                        <div className="flex flex-col">
                          <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                            Priorizar questões inéditas (evitar repetições)
                          </span>
                          <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                            Evita questões já respondidas proporcionalmente aos domínios do exame
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="start-custom-mode-btn"
                  onClick={handleStartCustom}
                  className="w-full py-2.5 px-4 bg-surface-secondary border border-border-strong text-text-primary font-sans text-xs font-semibold rounded-card hover:bg-text-primary hover:text-bg transition-colors cursor-pointer text-center"
                >
                  Iniciar Personalizado
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 bg-surface border border-border rounded-card text-center mb-10">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase tracking-wider block mb-2">
              Certificação em Preparação
            </span>
            <p className="font-sans text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
              O banco de questões oficiais e simulados estruturados para esta certificação estão em fase de elaboração técnica. Em breve estará disponível para execução.
            </p>
          </div>
        )}
      </main>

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
