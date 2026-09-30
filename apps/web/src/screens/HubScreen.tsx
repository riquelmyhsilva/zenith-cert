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
  const [reviewCount, setReviewCount] = useState({ total: 0, pending: 0, resolved: 0 });

  const answeredCount = activeSession ? Object.keys(activeSession.userAnswers || {}).length : 0;
  const totalCount = activeSession ? activeSession.questions.length : 0;
  const percent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
  const flaggedCount = activeSession?.flaggedIndices?.length || 0;
  const modeLabel = activeSession?.config?.mode === 'study' ? 'Modo Prática' : 'Modo Simulado';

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
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            sumScore += data.scorePercentage || 0;
            if (data.passed) passes++;
          });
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

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top Header */}
      <AppHeader
        currentTab="simulados"
        onNavigateRevisao={onOpenReview}
        onNavigateTelemetria={onOpenAnalytics}
        reviewPendingCount={reviewCount.pending}
      />

      {/* Main Hub Content */}
      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-16">
        {/* Banner & Stats */}
        <div className="border-b border-border pb-8 mb-8">
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-text-tertiary block mb-2">
            BANCO DE QUESTÕES OFICIAIS
          </span>
          <h1 className="font-sans text-2xl md:text-3xl font-semibold text-text-primary mb-2">
            Simulados de Certificação Cloud
          </h1>
          <p className="font-sans text-sm text-text-secondary max-w-[680px] leading-relaxed mb-6">
            Ambiente de preparação estruturado em escala de precisão técnica com os 5 formatos oficiais de questões.
          </p>

          {/* Stats Bar */}
          <div className="bg-surface border border-border rounded-card p-4 md:px-6 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col">
                <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                  {stats.totalExams}
                </span>
                <span className="font-mono text-[11px] text-text-tertiary tracking-wider">
                  SIMULADOS CONCLUÍDOS
                </span>
              </div>
              <div className="flex flex-col sm:border-l border-border sm:pl-4">
                <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                  {stats.avgScore}%
                </span>
                <span className="font-mono text-[11px] text-text-tertiary tracking-wider">
                  MÉDIA GERAL
                </span>
              </div>
              <div className="flex flex-col sm:border-l border-border sm:pl-4">
                <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                  {stats.passRate}%
                </span>
                <span className="font-mono text-[11px] text-text-tertiary tracking-wider">
                  TAXA DE APROVAÇÃO
                </span>
              </div>
            </div>

            {onOpenAnalytics && (
              <div className="pt-2 border-t border-border flex items-center justify-between">
                <span className="font-sans text-xs text-text-secondary">
                  Acompanhe sua acurácia global e diagnóstico por domínio.
                </span>
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  data-testid="stats-to-analytics-btn"
                  className="font-mono text-xs font-semibold text-text-primary hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Ver Telemetria Completa</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Caderno de Revisão Banner */}
          {onOpenReview && (
            <div
              data-testid="hub-review-card"
              className="mt-4 p-4 bg-surface border border-border rounded-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-badge bg-review-tint border border-review-text flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-review-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
                  </svg>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-sm font-semibold text-text-primary">
                      Caderno de Erros & Revisão
                    </span>
                    {reviewCount.pending > 0 ? (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-review-tint text-review-text border border-review-text rounded-badge uppercase">
                        {reviewCount.pending} Pendente(s)
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-correct-tint text-correct-text border border-correct-text rounded-badge uppercase">
                        Em dia
                      </span>
                    )}
                  </div>
                  <span className="font-sans text-xs text-text-secondary">
                    {reviewCount.total > 0
                      ? `${reviewCount.total} questão(ões) sinalizada(s) • ${reviewCount.resolved} dominada(s)`
                      : 'Sinalize questões durante os simulados para revisá-las com feedback isolado'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenReview}
                data-testid="hub-open-review-btn"
                className="px-3.5 py-2 font-sans text-xs font-semibold bg-surface-secondary border border-border-strong text-text-primary hover:bg-text-primary hover:text-bg rounded-card transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>Acessar Caderno de Revisão</span>
                <span>→</span>
              </button>
            </div>
          )}
        </div>

        {/* Active Session Resumption Card */}
        {activeSession && (
          <div
            data-testid="resumption-card"
            className="bg-surface border-2 border-border-strong rounded-card p-5 md:p-6 mb-8 shadow-sm flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-surface-secondary border border-border-strong rounded-badge text-text-primary uppercase tracking-wider">
                  {activeSession.config.certification || 'DP-900'}
                </span>
                <span className="font-mono text-xs font-semibold text-text-secondary">
                  {modeLabel.toUpperCase()}
                </span>
                <span className="font-mono text-[10px] font-semibold text-review-text px-2 py-0.5 bg-review-tint rounded-badge uppercase tracking-wider">
                  SESSÃO PAUSADA
                </span>
              </div>

              <div className="flex items-center gap-4 font-mono text-xs text-text-secondary tabular-nums">
                <span>Tempo: <strong className="text-text-primary font-semibold">{formattedTime}</strong></span>
                {flaggedCount > 0 && (
                  <span>Revisão: <strong className="text-review-text font-semibold">{flaggedCount}</strong></span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center font-mono text-xs text-text-secondary">
                <span>Progresso da tentativa anterior:</span>
                <strong className="text-text-primary tabular-nums">
                  {answeredCount} de {totalCount} questões respondidas ({percent}%)
                </strong>
              </div>
              <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-primary transition-all duration-150"
                  style={{ width: `${percent}%` }}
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
                  <svg className="w-4 h-4 text-bg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  Retomar Simulado Pausado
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
                Sua posição e respostas foram preservadas.
              </span>
            </div>
          </div>
        )}

        {/* Admin Debug Exam Setup Banner */}
        {isAdmin && (
          <div className="mb-8 p-4 bg-surface border border-border-strong rounded-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-badge bg-surface-secondary border border-border-strong flex items-center justify-center text-text-primary shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-4m4-8a4 4 0 00-8 0v3h8V8zM8 12H6m2 4H6m10 4v1M8 20v1m1-9v8a3 3 0 006 0v-8" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-sm font-semibold text-text-primary">
                  Painel de Debug Técnico (Admin)
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Execute testes de estresse de tipos de questão e validação de consistência.
                </span>
              </div>
            </div>

            <button
              type="button"
              data-testid="start-debug-exam-btn"
              onClick={() => {
                setSelectedExamForDebug(null);
                setIsDebugModalOpen(true);
              }}
              className="py-2 px-3.5 font-mono text-xs font-semibold bg-surface-secondary border border-border-strong text-text-primary hover:bg-text-primary hover:text-bg rounded-card transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <span>Simulado de Debug (Admin)</span>
            </button>
          </div>
        )}

        {/* Available Certifications Grid */}
        <div className="font-mono text-xs font-semibold tracking-wider text-text-tertiary mb-4">
          EXAMES DISPONÍVEIS
        </div>

        {/* Active Exams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {activeExams.map((exam) => (
            <ExamCard
              key={exam.id}
              exam={exam}
              questions={allQuestions}
              onSelectExam={onSelectExam}
            />
          ))}
        </div>

        {/* Coming Soon Exams Grid */}
        {comingSoonExams.length > 0 && (
          <div>
            <div className="font-mono text-xs font-semibold tracking-wider text-text-tertiary mb-4">
              EM PREPARAÇÃO
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {comingSoonExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          </div>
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
          allQuestions={
            selectedExamForDebug
              ? allQuestions.filter(
                  (q) => (q.certification || '').toUpperCase() === selectedExamForDebug.id.toUpperCase()
                )
              : allQuestions
          }
          onStartExam={(selectedQuestions, config) => {
            if (onStartDebugExam) {
              onStartDebugExam(selectedQuestions, {
                ...config,
                certification: selectedExamForDebug?.id || config.certification || 'DP-900',
              });
            }
          }}
        />
      )}
    </div>
  );
};
