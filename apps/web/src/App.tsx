import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { useQuestions, generateExamSet } from './hooks/useQuestions';
import { AuthScreen } from './screens/AuthScreen';
import { HubScreen } from './screens/HubScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { ExamScreen } from './screens/ExamScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { ExamDetailScreen } from './screens/ExamDetailScreen';
import { OverwriteSessionModal } from './components/ui/OverwriteSessionModal';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  saveCloudExamDraft,
  fetchCloudExamDraft,
  deleteCloudExamDraft,
  type ActiveExamSession,
} from './lib/sessionStorage';
import { getExamSessionApi } from './lib/api';
import { resolveRoute, buildExamUrl, buildAnalyticsUrl, buildReviewUrl } from './lib/navigation';
import {
  evaluateQuestionAnswer,
  sanitizeQuestion,
  getExamDefinition,
  getExamDefinitionBySlug,
  type ExamDefinition,
  type Question,
  type ExamConfig,
  type ExamAttempt,
  type UserAnswersMap,
  type QuestionHistoryMap,
} from '@zenith-cert/shared';
import {
  fetchUserQuestionHistory,
  recordExamQuestionAnswers,
  clearQuestionHistory,
  getLocalQuestionHistory,
} from './lib/questionHistoryService';

type ViewMode = 'hub' | 'exam-detail' | 'analytics' | 'review' | 'exam' | 'results';


export const App: React.FC = () => {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const { data: allQuestions = [], isLoading: questionsLoading } = useQuestions('ALL', {
    userId: user?.uid,
    enabled: !authLoading && Boolean(user),
  });

  const [questionHistory, setQuestionHistory] = useState<QuestionHistoryMap>(() =>
    getLocalQuestionHistory(user?.uid)
  );

  useEffect(() => {
    let mounted = true;
    fetchUserQuestionHistory(user?.uid).then((hist) => {
      if (mounted) setQuestionHistory(hist);
    });
    return () => {
      mounted = false;
    };
  }, [user?.uid]);

  const handleClearQuestionHistory = async (cert: string) => {
    const updated = await clearQuestionHistory(user?.uid, cert);
    setQuestionHistory(updated);
  };

  const [selectedExam, setSelectedExam] = useState<ExamDefinition | null>(() => {
    if (typeof window !== 'undefined') {
      const res = resolveRoute(window.location.pathname + window.location.search);
      if (res.examId) {
        return getExamDefinition(res.examId) ?? getExamDefinitionBySlug(res.examId) ?? null;
      }
    }
    return null;
  });

  const [view, setView] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const res = resolveRoute(window.location.pathname + window.location.search);
      if (res.route === 'exam-detail' && res.examId && (getExamDefinition(res.examId) ?? getExamDefinitionBySlug(res.examId))) {
        return 'exam-detail';
      }
      if (res.route === 'analytics') return 'analytics';
      if (res.route === 'review') return 'review';
    }
    return 'hub';
  });

  // Browser History popstate listener for back/forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPopState = () => {
      const res = resolveRoute(window.location.pathname + window.location.search);
      const exam = res.examId ? (getExamDefinition(res.examId) ?? getExamDefinitionBySlug(res.examId) ?? null) : null;

      if (res.route === 'exam-detail' && exam) {
        setSelectedExam(exam);
        setView('exam-detail');
        return;
      }
      if (res.route === 'analytics') {
        setSelectedExam(exam);
        setView('analytics');
        return;
      }
      if (res.route === 'review') {
        setSelectedExam(exam);
        setView('review');
        return;
      }
      setSelectedExam(null);
      setView('hub');
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSelectExam = (exam: ExamDefinition) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', buildExamUrl(exam.id));
    }
    setSelectedExam(exam);
    setView('exam-detail');
  };

  const handleReturnHub = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/simulados');
    }
    setSelectedExam(null);
    setView('hub');
  };

  const handleOpenAnalytics = (examId?: string) => {
    const cleanId = typeof examId === 'string' ? examId : undefined;
    const targetExam = cleanId ? (getExamDefinition(cleanId) ?? getExamDefinitionBySlug(cleanId) ?? null) : null;
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', buildAnalyticsUrl(targetExam?.id));
    }
    setSelectedExam(targetExam);
    setView('analytics');
  };

  const handleOpenReview = (examId?: string) => {
    const cleanId = typeof examId === 'string' ? examId : undefined;
    const targetExam = cleanId ? (getExamDefinition(cleanId) ?? getExamDefinitionBySlug(cleanId) ?? null) : null;
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', buildReviewUrl(targetExam?.id));
    }
    setSelectedExam(targetExam);
    setView('review');
  };

  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(getActiveExamSession);
  const [pendingConfig, setPendingConfig] = useState<ExamConfig | null>(null);
  const [isOverwriteModalOpen, setIsOverwriteModalOpen] = useState(false);
  const [isStartingExam, setIsStartingExam] = useState(false);

  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [activeFullQuestions, setActiveFullQuestions] = useState<Question[]>([]);
  const [activeConfig, setActiveConfig] = useState<ExamConfig>({
    mode: 'official',
    timeLimitMinutes: 60,
  });
  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [lastUserAnswers, setLastUserAnswers] = useState<UserAnswersMap>({});
  const [lastFlaggedQuestions, setLastFlaggedQuestions] = useState<Set<number>>(new Set());

  // Check and sync cloud draft from Firestore when user authenticates
  useEffect(() => {
    async function syncCloudDraft() {
      if (!user) return;
      const localDraft = getActiveExamSession();
      try {
        const cloudDraft = await fetchCloudExamDraft(user.uid);
        if (cloudDraft) {
          if (!localDraft || (cloudDraft.savedAt && cloudDraft.savedAt >= (localDraft.savedAt || 0))) {
            saveActiveExamSession(cloudDraft);
            setActiveSession(cloudDraft);
          }
        }
      } catch (e) {
        console.warn('[App] Failed to fetch cloud exam draft:', e);
      }
    }
    syncCloudDraft();
  }, [user]);

  // Show loading spinner during initial auth check
  if (authLoading || (questionsLoading && Boolean(user) && allQuestions.length === 0)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <span className="font-mono text-xs text-text-tertiary">CARREGANDO ZENITH CERT...</span>
      </div>
    );
  }

  // If unauthenticated, show Auth Screen
  if (!user) {
    return <AuthScreen />;
  }

  const executeStartExam = async (config: ExamConfig) => {
    const targetCert = config.certification || 'DP-900';
    let questionsPool = allQuestions.filter(
      (q) => (q.certification || '').toUpperCase() === targetCert.toUpperCase()
    );

    // Se as questões da certificação ainda não estiverem carregadas em memória, busca sob demanda da Cloud Function
    if (!questionsPool || questionsPool.length === 0) {
      setIsStartingExam(true);
      try {
        const sessionRes = await getExamSessionApi({
          certification: targetCert,
          mode: config.mode,
          count: config.count || (config.mode === 'full' ? 500 : 40),
          topic: config.topic,
          onlyValidated: config.onlyValidated,
        });

        if (sessionRes.questions && sessionRes.questions.length > 0) {
          const isTimed = config.mode === 'official' && (config.timeLimitMinutes || 0) > 0;
          const newSession: ActiveExamSession = {
            questions: sessionRes.questions as Question[],
            fullQuestions: sessionRes.questions as Question[],
            config,
            currentIndex: 0,
            userAnswers: {},
            flaggedIndices: [],
            checkedIndices: [],
            navigatedIndices: [],
            timeSpent: 0,
            timeRemaining: isTimed ? (config.timeLimitMinutes || 60) * 60 : 0,
            savedAt: Date.now(),
          };

          saveActiveExamSession(newSession);
          if (user?.uid) {
            saveCloudExamDraft(user.uid, newSession);
          }
          setActiveSession(newSession);
          setActiveQuestions(sessionRes.questions as Question[]);
          setActiveFullQuestions(sessionRes.questions as Question[]);
          setActiveConfig(config);
          setView('exam');
          return;
        }
      } catch (err: any) {
        console.error('[App] Erro ao obter sessão de exame sob demanda:', err);
      } finally {
        setIsStartingExam(false);
      }

      alert('Nenhuma questão disponível no momento. Verifique sua conexão ou contate o suporte.');
      return;
    }

    const { examQuestions, fullQuestions } = generateExamSet(questionsPool, {
      certification: targetCert,
      mode: config.mode,
      count: config.count || (config.mode === 'full' ? questionsPool.length : 40),
      topic: config.topic,
      shuffle: true,
      sanitize: config.mode === 'official',
      includeAdminDebug: isAdmin,
      onlyValidated: config.onlyValidated,
      questionHistory,
      avoidRepeats: config.avoidRepeats !== false,
    });

    const isTimed = config.mode === 'official' && (config.timeLimitMinutes || 0) > 0;
    const newSession: ActiveExamSession = {
      attemptId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `attempt_${Date.now()}`,
      questions: examQuestions as Question[],
      fullQuestions,
      config,
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [],
      timeSpent: 0,
      timeRemaining: isTimed ? (config.timeLimitMinutes || 60) * 60 : 0,
      savedAt: Date.now(),
    };

    saveActiveExamSession(newSession);
    if (user?.uid) {
      saveCloudExamDraft(user.uid, newSession);
    }
    setActiveSession(newSession);
    setActiveQuestions(examQuestions as Question[]);
    setActiveFullQuestions(fullQuestions);
    setActiveConfig(config);
    setView('exam');
  };

  const handleStartExam = (config: ExamConfig) => {
    const currentSaved = getActiveExamSession();
    if (currentSaved) {
      setActiveSession(currentSaved);
      setPendingConfig(config);
      setIsOverwriteModalOpen(true);
      return;
    }

    executeStartExam(config);
  };

  const handleConfirmOverwrite = () => {
    setIsOverwriteModalOpen(false);
    clearActiveExamSession();
    if (user?.uid) {
      deleteCloudExamDraft(user.uid);
    }
    setActiveSession(null);
    if (pendingConfig) {
      executeStartExam(pendingConfig);
      setPendingConfig(null);
    }
  };

  const handleResumeExam = () => {
    setIsOverwriteModalOpen(false);
    const session = getActiveExamSession();
    if (session) {
      let resolvedFullQuestions = session.fullQuestions || session.questions;
      if (allQuestions && allQuestions.length > 0) {
        const fullMap = new Map(allQuestions.map((q) => [q.id, q]));
        const hasMissingAnswers = resolvedFullQuestions.some((q) => {
          if (q.questionType === 'drag_and_drop') {
            return !q.correctMapping;
          }
          return !q.correctAnswers;
        });
        if (hasMissingAnswers) {
          resolvedFullQuestions = session.questions.map((sq) => {
            if (sq.id && fullMap.has(sq.id)) {
              return fullMap.get(sq.id)!;
            }
            return sq;
          });
        }
      }
      setActiveSession(session);
      setActiveQuestions(session.questions);
      setActiveFullQuestions(resolvedFullQuestions || session.questions);
      setActiveConfig(session.config);
      setView('exam');
    }
  };

  const handleDiscardSession = () => {
    if (window.confirm('Tem certeza que deseja descartar o simulado pausado? Todo o progresso desta tentativa será cancelado.')) {
      clearActiveExamSession();
      if (user?.uid) {
        deleteCloudExamDraft(user.uid);
      }
      setActiveSession(null);
    }
  };

  const handleExamComplete = (
    attempt: ExamAttempt,
    userAnswers: UserAnswersMap,
    flaggedQuestions: Set<number>
  ) => {
    clearActiveExamSession();
    if (!activeConfig.isDebugMode && user?.uid) {
      deleteCloudExamDraft(user.uid);
    }
    setActiveSession(null);
    setLastAttempt(attempt);
    setLastUserAnswers(userAnswers);
    setLastFlaggedQuestions(flaggedQuestions);
    setView('results');

    // Record answered questions in question history (both locally & synced to Firestore)
    if (!activeConfig.isDebugMode && activeFullQuestions.length > 0) {
      recordExamQuestionAnswers(user?.uid, activeFullQuestions, userAnswers)
        .then((updatedHist) => setQuestionHistory(updatedHist))
        .catch((err) => console.warn('[App] Failed to record question history:', err));
    }
  };

  const handleRetryAll = () => {
    if (activeFullQuestions.length > 0) {
      executeStartExam(activeConfig);
    } else {
      setView('hub');
    }
  };

  const handleRetryFailed = () => {
    if (!lastAttempt || activeFullQuestions.length === 0) {
      setView('hub');
      return;
    }

    const failedQuestions = activeFullQuestions.filter((q, idx) => {
      return !evaluateQuestionAnswer(q, lastUserAnswers[idx]);
    });

    if (failedQuestions.length === 0) {
      alert('Você acertou todas as questões!');
      return;
    }

    const sanitizedFailed = activeConfig.mode === 'official'
      ? (failedQuestions.map((q) => sanitizeQuestion(q, { includeAdminDebug: isAdmin })) as Question[])
      : failedQuestions;

    const isTimed = activeConfig.mode === 'official' && (activeConfig.timeLimitMinutes || 0) > 0;
    const retrySession: ActiveExamSession = {
      attemptId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `attempt_${Date.now()}`,
      questions: sanitizedFailed,
      fullQuestions: failedQuestions,
      config: activeConfig,
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [],
      timeSpent: 0,
      timeRemaining: isTimed ? (activeConfig.timeLimitMinutes || 60) * 60 : 0,
      savedAt: Date.now(),
    };

    saveActiveExamSession(retrySession);
    setActiveSession(retrySession);
    setActiveQuestions(sanitizedFailed);
    setActiveFullQuestions(failedQuestions);
    setView('exam');
  };

  const handleStartDomainPractice = (topicKey: string) => {
    handleStartExam({
      mode: 'study',
      timeLimitMinutes: 0,
      certification: 'DP-900',
      topic: topicKey,
      count: 20,
    });
  };

  const handleStartFocusedReviewPractice = (questions: Question[], cert?: string) => {
    if (!questions || questions.length === 0) return;
    const targetCert = cert || selectedExam?.id || questions[0]?.certification || 'DP-900';
    const config: ExamConfig = {
      mode: 'study',
      timeLimitMinutes: 0,
      certification: targetCert,
      count: questions.length,
    };

    const newSession: ActiveExamSession = {
      attemptId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `attempt_${Date.now()}`,
      questions,
      fullQuestions: questions,
      config,
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [],
      timeSpent: 0,
      timeRemaining: 0,
      savedAt: Date.now(),
    };

    saveActiveExamSession(newSession);
    if (user?.uid) {
      saveCloudExamDraft(user.uid, newSession);
    }
    setActiveSession(newSession);
    setActiveQuestions(questions);
    setActiveFullQuestions(questions);
    setActiveConfig(config);
    setView('exam');
  };

  const handleStartDebugExam = (selectedQuestions: Question[], config: ExamConfig) => {
    // 1. Strict security check: only admins can initiate debug exams
    if (!isAdmin) {
      alert('Acesso negado. Apenas administradores podem iniciar simulados de debug.');
      return;
    }

    if (!selectedQuestions || selectedQuestions.length === 0) {
      alert('Selecione ao menos 1 questão para iniciar o simulado de debug.');
      return;
    }

    const isTimed = config.mode === 'official' && (config.timeLimitMinutes || 0) > 0;
    const debugConfig: ExamConfig = {
      ...config,
      isDebugMode: true,
    };

    const newSession: ActiveExamSession = {
      attemptId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `debug_attempt_${Date.now()}`,
      questions: selectedQuestions, // Complete unsanitized questions
      fullQuestions: selectedQuestions,
      config: debugConfig,
      isDebugMode: true,
      currentIndex: 0,
      userAnswers: {},
      flaggedIndices: [],
      checkedIndices: [],
      navigatedIndices: [],
      timeSpent: 0,
      timeRemaining: isTimed ? (config.timeLimitMinutes || 60) * 60 : 0,
      savedAt: Date.now(),
    };

    // Save exclusively to local storage, DO NOT save to Firestore exam_drafts
    saveActiveExamSession(newSession);
    setActiveSession(newSession);
    setActiveQuestions(selectedQuestions);
    setActiveFullQuestions(selectedQuestions);
    setActiveConfig(debugConfig);
    setView('exam');
  };

  return (
    <div className="min-h-screen bg-bg text-text-primary">
      {view === 'hub' && (
        <HubScreen
          onSelectExam={handleSelectExam}
          onStartExam={handleStartExam}
          activeSession={activeSession}
          onResumeExam={handleResumeExam}
          onDiscardSession={handleDiscardSession}
          onOpenAnalytics={handleOpenAnalytics}
          onOpenReview={handleOpenReview}
          isAdmin={isAdmin}
          allQuestions={allQuestions}
          onStartDebugExam={handleStartDebugExam}
        />
      )}

      {view === 'exam-detail' && selectedExam && (
        <ExamDetailScreen
          exam={selectedExam}
          questions={allQuestions}
          activeSession={activeSession}
          onResumeExam={handleResumeExam}
          onDiscardSession={handleDiscardSession}
          onStartExam={handleStartExam}
          onReturnHub={handleReturnHub}
          onOpenAnalytics={() => handleOpenAnalytics(selectedExam.id)}
          onOpenReview={() => handleOpenReview(selectedExam.id)}
          isAdmin={isAdmin}
          onStartDebugExam={handleStartDebugExam}
          questionHistory={questionHistory}
          onClearQuestionHistory={handleClearQuestionHistory}
        />
      )}

      {view === 'analytics' && (
        <AnalyticsScreen
          onReturnHub={handleReturnHub}
          onReturnExam={selectedExam ? () => handleSelectExam(selectedExam) : undefined}
          onOpenReview={() => handleOpenReview(selectedExam?.id)}
          selectedExam={selectedExam}
          onSelectExam={(exam) => {
            setSelectedExam(exam);
            if (typeof window !== 'undefined') {
              window.history.pushState({}, '', buildAnalyticsUrl(exam?.id));
            }
          }}
          onStartDomainPractice={(topicKey) => {
            const cert = selectedExam?.id || 'DP-900';
            handleStartExam({
              mode: 'study',
              timeLimitMinutes: 0,
              certification: cert,
              topic: topicKey,
              count: 20,
            });
          }}
          onStartExam={() => {
            const exam = selectedExam || getExamDefinition('DP-900');
            handleStartExam({
              mode: 'official',
              timeLimitMinutes: exam?.officialConfig?.timeLimitMinutes || 60,
              certification: exam?.id || 'DP-900',
              count: exam?.officialConfig?.questionCount || 40,
            });
          }}
        />
      )}

      {view === 'review' && (
        <ReviewScreen
          onReturnHub={handleReturnHub}
          onReturnExam={selectedExam ? () => handleSelectExam(selectedExam) : undefined}
          onOpenAnalytics={() => handleOpenAnalytics(selectedExam?.id)}
          selectedExam={selectedExam}
          onSelectExam={(exam) => {
            setSelectedExam(exam);
            if (typeof window !== 'undefined') {
              window.history.pushState({}, '', buildReviewUrl(exam?.id));
            }
          }}
          onStartFocusedPractice={(questions) =>
            handleStartFocusedReviewPractice(questions, selectedExam?.id)
          }
        />
      )}

      {view === 'exam' && (
        <ExamScreen
          questions={activeQuestions}
          fullQuestions={activeFullQuestions}
          config={activeConfig}
          isAdmin={isAdmin}
          onExit={() => {
            setActiveSession(getActiveExamSession());
            handleReturnHub();
          }}
          onComplete={handleExamComplete}
        />
      )}

      {view === 'results' && lastAttempt && (
        <ResultsScreen
          attempt={lastAttempt}
          questions={activeFullQuestions}
          userAnswers={lastUserAnswers}
          flaggedQuestions={lastFlaggedQuestions}
          isAdmin={isAdmin}
          onRetryAll={handleRetryAll}
          onRetryFailed={handleRetryFailed}
          onOpenReview={() => handleOpenReview(lastAttempt.certification)}
          onReturnHub={() => {
            setActiveSession(getActiveExamSession());
            handleReturnHub();
          }}
        />
      )}

      {/* Overwrite Prevention Confirmation Modal */}
      <OverwriteSessionModal
        isOpen={isOverwriteModalOpen}
        onClose={() => {
          setIsOverwriteModalOpen(false);
          setPendingConfig(null);
        }}
        onConfirmOverwrite={handleConfirmOverwrite}
        onResumeExisting={handleResumeExam}
        activeSession={activeSession}
      />
    </div>
  );
};
