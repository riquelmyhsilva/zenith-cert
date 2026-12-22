import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { CustomExamModal } from '../components/ui/CustomExamModal';
import { AppHeader } from '../components/layout/AppHeader';
import { ExamCard } from '../components/ui/ExamCard';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  EXAMS_REGISTRY,
  getExamDefinition,
  type ExamConfig,
  type ExamDefinition,
  type Question,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';
import { fetchUserReviewItems } from '../lib/reviewService';
import { DebugExamSetup } from '../components/ui/DebugExamSetup';
import { getScoreTextClass } from '../lib/scoreColor';
import { CertificationBadge } from '../components/common/CertificationBadge';

export interface HubScreenProps {
  onSelectExam?: (exam: ExamDefinition) => void;
  onStartExam?: (config: ExamConfig) => void;
  activeSession?: ActiveExamSession | null;
  onResumeExam?: () => void;
  onDiscardSession?: () => void;
  onOpenAnalytics?: () => void;
  onOpenReview?: () => void;
  isAdmin?: boolean;
  allQuestions?: Question[];
  onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
}

interface RecentAttemptItem {
  id: string;
  certification: string;
  mode: string;
  scorePercentage: number;
  dateMs: number;
}

function formatPlural(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatAttemptDate(dateMs: number): string {
  if (!dateMs) return 'Data recente';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date(dateMs))
      .replace(/\./g, '');
  } catch {
    return 'Data recente';
  }
}

function formatAttemptMode(mode?: string): string {
  if (mode === 'study') return 'Simulado de treino';
  if (mode === 'custom') return 'Simulado personalizado';
  if (mode === 'full') return 'Banco completo';
  return 'Simulado real';
}

function extractDateMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof raw === 'object' && raw !== null && 'toMillis' in raw && typeof (raw as { toMillis: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export const HubScreen: React.FC<HubScreenProps> = ({
  onSelectExam,
  onStartExam,
  activeSession,
  onResumeExam,
  onDiscardSession,
  onOpenAnalytics,
  onOpenReview,
  isAdmin = false,
  allQuestions = [],
  onStartDebugExam,
}) => {
  const { user } = useAuth();
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);
  const [selectedExamForCustom, setSelectedExamForCustom] = useState<ExamDefinition | null>(null);
  const [selectedExamForDebug, setSelectedExamForDebug] = useState<ExamDefinition | null>(null);

  const [stats, setStats] = useState({ totalExams: 0, avgScore: 0, passRate: 0 });
  const [recentAttempts, setRecentAttempts] = useState<RecentAttemptItem[]>([]);
  const [reviewCount, setReviewCount] = useState({ total: 0, pending: 0, resolved: 0 });

  const answeredCount = activeSession ? Object.keys(activeSession.userAnswers || {}).length : 0;
  const totalCount = activeSession ? activeSession.questions.length : 0;
  const percent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
  const flaggedCount = activeSession?.flaggedIndices?.length || 0;
  const modeLabel = activeSession?.config?.mode === 'study' ? 'Modo treino' : 'Simulado real';
  const activeCertLabel = activeSession?.config?.certification || 'DP-900';
  const activeCertDef = getExamDefinition(activeCertLabel);
  const activeCertTitle = activeCertDef?.title || '';
  const answeredLabel = answeredCount === 1 ? 'respondida' : 'respondidas';

  const minutesSpent = Math.floor(Math.max(0, activeSession?.timeSpent || 0) / 60);
  const secondsSpent = Math.max(0, activeSession?.timeSpent || 0) % 60;
  const formattedTime = `${String(minutesSpent).padStart(2, '0')}:${String(secondsSpent).padStart(2, '0')}`;

  const activeExams = EXAMS_REGISTRY.filter((e) => e.status === 'active');
  const comingSoonExams = EXAMS_REGISTRY.filter((e) => e.status === 'coming_soon');

  useEffect(() => {
    async function loadStats() {
      if (!db || !user) return;
      try {
        const q = query(collection(db, 'exam_attempts'), where('userId', '==', user.uid));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          let sumScore = 0;
          let passes = 0;
          const items: RecentAttemptItem[] = [];

          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const score = Math.round(data.scorePercentage || 0);
            sumScore += data.scorePercentage || 0;
            if (data.passed) passes++;
            items.push({
              id: docSnap.id,
              certification: data.certification || 'DP-900',
              mode: data.mode || 'official',
              scorePercentage: score,
              dateMs: extractDateMs(data.completedAt || data.createdAt || data.timestamp),
            });
          });

          items.sort((a, b) => b.dateMs - a.dateMs);
          setRecentAttempts(items.slice(0, 3));

          const total = snapshot.size;
          setStats({
            totalExams: total,
            avgScore: Math.round(sumScore / total),
            passRate: Math.round((passes / total) * 100),
          });
        }
      } catch (e) {
        console.warn('Could not load user stats:', e);
      }
    }
    loadStats();
  }, [user]);

  useEffect(() => {
    async function loadReview() {
      try {
        const items = await fetchUserReviewItems(user?.uid);
        const pending = items.filter((i) => i.status === 'pending').length;
        const resolved = items.filter((i) => i.status === 'resolved').length;
        setReviewCount({ total: items.length, pending, resolved });
      } catch (e) {
        console.warn('Could not load review stats in Hub:', e);
      }
    }
    loadReview();
  }, [user]);

  const handleOpenNewExam = () => {
    setSelectedExamForCustom(activeExams[0] || getExamDefinition('DP-900') || null);
    setIsCustomModalOpen(true);
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface text-text-primary">
      {/* Top Header */}
      <AppHeader
        currentTab="simulados"
        onNavigateRevisao={() => onOpenReview?.()}
        onNavigateTelemetria={() => onOpenAnalytics?.()}
        reviewPendingCount={reviewCount.pending}
      />

      {/* Main Hub Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 lg:py-12 flex flex-col gap-10 lg:gap-12">
        {/* 1. Compact Operational Page Header */}
        <section
          aria-labelledby="page-title"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-outline"
        >
          <div className="flex flex-col gap-1">
            <h1
              id="page-title"
              className="font-display text-2xl sm:text-[26px] font-semibold text-text-primary tracking-[-0.02em] leading-tight"
            >
              Início
            </h1>
            <p className="font-sans text-sm text-text-secondary">
              Escolha uma certificação Microsoft em Dados ou IA para praticar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewExam}
              className={
                activeSession
                  ? 'inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-card border border-outline-strong bg-surface text-text-primary font-sans text-sm font-medium hover:bg-surface-subtle transition-colors cursor-pointer'
                  : 'inline-flex items-center justify-center min-h-[40px] px-5 py-2 rounded-card bg-primary text-on-primary font-sans text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer'
              }
            >
              Novo simulado
            </button>
          </div>
        </section>

        {/* 2. Compact Active Session Strip (only when paused session exists) */}
        {activeSession && (
          <section
            data-testid="resumption-card"
            aria-label="Sessão em andamento"
            className="bg-surface border border-outline rounded-card px-5 py-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <CertificationBadge code={activeCertLabel} size="md" className="w-10 h-10" />
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm sm:text-base font-semibold text-text-primary">
                    {activeCertLabel}
                  </span>
                  {activeCertTitle && (
                    <>
                      <span className="text-outline-strong" aria-hidden="true">·</span>
                      <span className="font-display text-sm font-medium text-text-secondary truncate">
                        {activeCertTitle}
                      </span>
                    </>
                  )}
                  <span className="font-sans text-xs font-medium px-2 py-0.5 bg-warning-container text-warning-text rounded-badge">
                    Pausada
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-sm text-text-secondary mt-1 tabular-nums">
                  <span>{modeLabel}</span>
                  <span className="text-outline-strong" aria-hidden="true">·</span>
                  <span>
                    {answeredCount} de {totalCount} {answeredLabel}
                  </span>
                  <span
                    className="inline-flex w-20 sm:w-24 h-1 rounded-full bg-outline overflow-hidden align-middle"
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progresso da sessão pausada"
                  >
                    <span
                      className="h-full bg-primary-text transition-[width] duration-200"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="text-outline-strong" aria-hidden="true">·</span>
                  <span>{formattedTime}</span>
                  {flaggedCount > 0 && (
                    <>
                      <span className="text-outline-strong" aria-hidden="true">·</span>
                      <span className="text-warning-text">
                        {formatPlural(flaggedCount, 'marcada', 'marcadas')}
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
                className="px-2.5 py-2 font-sans text-sm font-medium text-text-secondary bg-transparent hover:text-error rounded-card transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={onResumeExam}
                data-testid="resume-exam-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-card bg-primary text-on-primary font-sans text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text whitespace-nowrap"
              >
                <span>Retomar</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}

        {/* 3. Available Certifications Grid */}
        <section aria-labelledby="exams-heading" className="flex flex-col gap-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="exams-heading"
              className="font-display text-xl font-semibold text-text-primary"
            >
              Simulados recentes
            </h2>
            <span className="font-sans text-sm text-text-secondary tabular-nums pr-0.5 shrink-0">
              {formatPlural(activeExams.length, 'simulado disponível', 'simulados disponíveis')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {activeExams.map((exam) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                questions={allQuestions}
                onSelectExam={onSelectExam}
              />
            ))}
          </div>

          {comingSoonExams.length > 0 && (
            <div className="flex flex-col gap-2.5 pt-1">
              {comingSoonExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}
        </section>

        {/* 4. Lower 2-Column Section: Average Performance + Recent Attempts & Review */}
        <section
          aria-label="Resumo de desempenho e histórico"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          {/* Left Column: Average Performance */}
          <div className="lg:col-span-5 flex flex-col gap-4 h-full">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Desempenho médio
              </h2>
              {onOpenAnalytics && (
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  data-testid="stats-to-analytics-btn"
                  className="font-sans text-sm font-medium text-primary-text hover:text-primary-hover underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Ver estatísticas completas
                </button>
              )}
            </div>

            <div className="bg-surface border border-outline rounded-card px-6 flex-1 flex flex-col divide-y divide-outline">
              <div className="flex-1 py-4 flex items-center justify-between gap-4">
                <span className="font-sans text-sm text-text-secondary">
                  Taxa média de acerto
                </span>
                <span
                  className={`font-display text-2xl font-semibold tabular-nums ${
                    stats.totalExams > 0 ? getScoreTextClass(stats.avgScore) : 'text-text-primary'
                  }`}
                >
                  {stats.avgScore}%
                </span>
              </div>

              <div className="flex-1 py-4 flex items-center justify-between gap-4">
                <span className="font-sans text-sm text-text-secondary">
                  Simulados concluídos
                </span>
                <span className="font-display text-2xl font-semibold text-text-primary tabular-nums">
                  {stats.totalExams}
                </span>
              </div>

              <div className="flex-1 py-4 flex items-center justify-between gap-4">
                <span className="font-sans text-sm text-text-secondary">
                  Questões para revisar
                </span>
                <span
                  className={`font-display text-2xl font-semibold tabular-nums ${
                    reviewCount.pending > 0 ? 'text-warning-text' : 'text-success'
                  }`}
                >
                  {reviewCount.pending}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Recent Attempts (single flat card) */}
          <div className="lg:col-span-7 flex flex-col gap-4 h-full">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Últimos simulados realizados
            </h2>

            <div className="bg-surface border border-solid border-outline rounded-card overflow-hidden flex-1 flex flex-col">
              {recentAttempts.length > 0 ? (
                <ul className="divide-y divide-outline m-0 p-0 list-none">
                  {recentAttempts.map((item) => (
                    <li
                      key={item.id}
                      className="px-6 py-4 flex items-center justify-between gap-4 bg-surface"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono text-[13px] font-semibold text-text-primary bg-surface border border-outline px-2.5 py-1 rounded-badge shrink-0">
                          {item.certification}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-display text-base font-semibold text-text-primary truncate">
                            {formatAttemptMode(item.mode)}
                          </span>
                          <span className="font-sans text-sm text-text-secondary tabular-nums">
                            {formatAttemptDate(item.dateMs)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 shrink-0">
                        <span
                          className={`font-display text-base font-semibold tabular-nums ${getScoreTextClass(
                            item.scorePercentage
                          )}`}
                        >
                          {item.scorePercentage}%
                        </span>
                        {onOpenAnalytics && (
                          <button
                            type="button"
                            onClick={onOpenAnalytics}
                            className="font-sans text-sm font-semibold text-primary-text hover:text-primary-hover underline underline-offset-4 cursor-pointer whitespace-nowrap"
                          >
                            Ver resultado
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-5 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-sans text-sm font-medium text-text-primary">
                      Nenhum simulado concluído ainda
                    </span>
                    <span className="font-sans text-xs text-text-secondary">
                      Seus resultados recentes aparecerão aqui após a primeira tentativa.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Full-width Compact Revisão Card */}
        {onOpenReview && (
          <section aria-label="Revisão de questões">
            <div
              data-testid="hub-review-card"
              className="bg-surface border border-outline rounded-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-display text-base font-semibold text-text-primary">
                    Revisão
                  </span>
                  {reviewCount.pending > 0 ? (
                    <span className="font-sans text-xs font-medium px-2 py-0.5 bg-warning-container text-warning-on-container rounded-badge tabular-nums">
                      {formatPlural(reviewCount.pending, 'pendente', 'pendentes')}
                    </span>
                  ) : (
                    <span className="font-sans text-xs font-medium px-2 py-0.5 bg-success-container text-success-on-container rounded-badge">
                      Em dia
                    </span>
                  )}
                </div>
                <span className="font-sans text-xs text-text-secondary tabular-nums">
                  {reviewCount.total > 0
                    ? `${formatPlural(reviewCount.total, 'sinalizada', 'sinalizadas')} · ${formatPlural(reviewCount.resolved, 'dominada', 'dominadas')}`
                    : 'Sinalize questões durante os simulados para revisar com foco.'}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenReview}
                data-testid="hub-open-review-btn"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-card border border-outline-strong bg-surface text-text-primary font-sans text-xs font-semibold hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Acessar revisão</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}

        {/* 5. Discreet Admin Debug Footer (only for admins) */}
        {isAdmin && (
          <footer className="mt-2 pt-6 border-t border-outline">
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
                onClick={() => {
                  setSelectedExamForDebug(null);
                  setIsDebugModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-card border border-solid border-outline-strong bg-surface text-text-primary font-sans text-xs font-medium hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Abrir simulado de debug
              </button>
            </div>
          </footer>
        )}
      </main>

      {/* Dynamic Custom Exam Modal */}
      <CustomExamModal
        isOpen={isCustomModalOpen}
        onClose={() => {
          setIsCustomModalOpen(false);
          setSelectedExamForCustom(null);
        }}
        exam={selectedExamForCustom || getExamDefinition('DP-900')}
        questions={allQuestions}
        onSubmit={(config) => {
          const exam = selectedExamForCustom || getExamDefinition(config.certification) || getExamDefinition('DP-900')!;
          onStartExam?.({
            mode: config.mode,
            timeLimitMinutes: config.mode === 'official' ? exam.officialConfig.timeLimitMinutes : 0,
            certification: config.certification || exam.id,
            topic: config.topic === 'all' ? null : config.topic,
            count: config.count,
            ...(config.onlyValidated ? { onlyValidated: true } : {}),
            ...(config.avoidRepeats !== undefined ? { avoidRepeats: config.avoidRepeats } : {}),
          });
        }}
      />

      {/* Admin Debug Exam Setup Modal */}
      {isAdmin && (
        <DebugExamSetup
          isOpen={isDebugModalOpen}
          onClose={() => {
            setIsDebugModalOpen(false);
            setSelectedExamForDebug(null);
          }}
          allQuestions={allQuestions}
          initialCertification={selectedExamForDebug?.id || 'all'}
          onStartExam={(selectedQuestions, config) => {
            if (onStartDebugExam) {
              onStartDebugExam(selectedQuestions, {
                ...config,
                certification: config.certification || selectedExamForDebug?.id || 'DP-900',
              });
            }
          }}
        />
      )}
    </div>
  );
};
