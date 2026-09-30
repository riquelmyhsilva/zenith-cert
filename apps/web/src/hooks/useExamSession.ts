import { useState, useEffect, useCallback, useRef } from 'react';
import {
  gradeExamSubmission,
  evaluateQuestionAnswer,
  type Question,
  type UserAnswersMap,
  type UserAnswerValue,
  type ExamConfig,
  type ExamAttempt,
} from '@zenith-cert/shared';
import { auth } from '../lib/firebase';
import {
  getActiveExamSession,
  saveActiveExamSession,
  clearActiveExamSession,
  deleteCloudExamDraft,
  ACTIVE_EXAM_SESSION_KEY,
  type ActiveExamSession,
} from '../lib/sessionStorage';
import { syncFlaggedQuestions } from '../lib/reviewService';
import { submitExamAttemptApi } from '../lib/api';

export { evaluateQuestionAnswer, gradeExamSubmission, ACTIVE_EXAM_SESSION_KEY };

export function useExamSession(
  questions: Question[],
  config: ExamConfig,
  onComplete: (
    result: ExamAttempt,
    userAnswers: UserAnswersMap,
    flaggedQuestions: Set<number>
  ) => void,
  fullQuestions?: Question[]
) {
  // Try to recover persisted state if matching current session
  const getInitialState = () => {
    try {
      const saved = getActiveExamSession();
      if (saved && saved.questions && saved.questions.length === questions.length) {
        return {
          attemptId: saved.attemptId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `attempt_${Date.now()}`),
          currentIndex: saved.currentIndex,
          userAnswers: saved.userAnswers || {},
          flaggedIndices: saved.flaggedIndices || [],
          checkedIndices: saved.checkedIndices || [],
          navigatedIndices: saved.navigatedIndices || [],
          timeSpent: saved.timeSpent || 0,
          timeRemaining: saved.timeRemaining,
          isDebugMode: Boolean(saved.isDebugMode ?? config.isDebugMode),
        };
      }
    } catch {
      // Ignore recovery errors
    }
    const isTimed = config.mode === 'official' && config.timeLimitMinutes > 0;
    return {
      attemptId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `attempt_${Date.now()}`,
      currentIndex: 0,
      userAnswers: {} as UserAnswersMap,
      flaggedIndices: [] as number[],
      checkedIndices: [] as number[],
      navigatedIndices: [] as number[],
      timeSpent: 0,
      timeRemaining: isTimed ? config.timeLimitMinutes * 60 : 0,
      isDebugMode: Boolean(config.isDebugMode),
    };
  };

  const initial = useRef(getInitialState()).current;

  const attemptIdRef = useRef(initial.attemptId);
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentIndex, setCurrentIndexState] = useState(initial.currentIndex);
  const [userAnswers, setUserAnswers] = useState<UserAnswersMap>(initial.userAnswers);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<number>>(
    new Set(initial.flaggedIndices)
  );
  const [checkedQuestions, setCheckedQuestions] = useState<Set<number>>(
    new Set(initial.checkedIndices)
  );
  const [navigatedQuestions, setNavigatedQuestions] = useState<Set<number>>(
    new Set(initial.navigatedIndices)
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isTimed = config.mode === 'official' && config.timeLimitMinutes > 0;
  const [timeRemaining, setTimeRemaining] = useState(initial.timeRemaining);
  const [timeSpent, setTimeSpent] = useState(initial.timeSpent);

  const timeSpentRef = useRef(initial.timeSpent);
  const userAnswersRef = useRef(userAnswers);
  const flaggedQuestionsRef = useRef(flaggedQuestions);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    userAnswersRef.current = userAnswers;
  }, [userAnswers]);

  useEffect(() => {
    flaggedQuestionsRef.current = flaggedQuestions;
  }, [flaggedQuestions]);

  // Sync complete active session to persistent storage on every change (if not submitting)
  useEffect(() => {
    if (isSubmittingRef.current) return;
    try {
      const stateToSave: ActiveExamSession = {
        attemptId: attemptIdRef.current,
        questions,
        fullQuestions: fullQuestions || questions,
        config,
        isDebugMode: Boolean(config.isDebugMode || initial.isDebugMode),
        currentIndex,
        userAnswers,
        flaggedIndices: Array.from(flaggedQuestions),
        checkedIndices: Array.from(checkedQuestions),
        navigatedIndices: Array.from(navigatedQuestions),
        timeSpent,
        timeRemaining,
        savedAt: Date.now(),
      };
      saveActiveExamSession(stateToSave);
    } catch {
      // Ignore session storage errors
    }
  }, [questions, fullQuestions, config, currentIndex, userAnswers, flaggedQuestions, checkedQuestions, navigatedQuestions, timeSpent, timeRemaining, initial.isDebugMode]);

  // Warn user before closing or reloading during active exam
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isSubmittingRef.current) return;
      e.preventDefault();
      e.returnValue = '';
      return '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const handleFinish = useCallback(async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const questionsToGrade = (fullQuestions && fullQuestions.length > 0) ? fullQuestions : questions;
    const questionIds = questionsToGrade.map((q) => q.id || '').filter(Boolean);
    const currentAnswers = userAnswersRef.current;
    const currentFlagged = flaggedQuestionsRef.current;
    const currentTimeSpent = timeSpentRef.current;
    const currentAttemptId = attemptIdRef.current;
    const isDebug = Boolean(config.isDebugMode || initial.isDebugMode);

    try {
      let attempt: ExamAttempt;

      if (isDebug) {
        // Debug mode: Client-side local evaluation only. Never submit to backend or persist attempt.
        attempt = gradeExamSubmission({
          questions: questionsToGrade,
          userAnswers: currentAnswers,
          certification: config.certification || 'DP-900',
          mode: config.mode,
          timeSpentSeconds: currentTimeSpent,
          userId: auth.currentUser?.uid,
        });
        attempt.id = currentAttemptId;
        attempt.attemptId = currentAttemptId;

        // Synchronize flagged questions to personal review items if admin flagged any
        if (currentFlagged.size > 0) {
          await syncFlaggedQuestions(
            auth.currentUser?.uid,
            questionsToGrade,
            currentFlagged
          ).catch((e) => console.warn('[useExamSession] Sync review items failed:', e));
        }

        // Clean up local session only, no cloud draft cleanup needed
        clearActiveExamSession();

        onComplete(attempt, currentAnswers, currentFlagged);
        return;
      }

      if (questionIds.length > 0 && auth.currentUser) {
        const res = await submitExamAttemptApi({
          attemptId: currentAttemptId,
          certification: config.certification || 'DP-900',
          mode: config.mode,
          timeSpentSeconds: currentTimeSpent,
          questionIds,
          userAnswers: currentAnswers,
        });
        attempt = res.attempt;
      } else {
        // Local evaluation for study mode without backend user or isolated preview
        attempt = gradeExamSubmission({
          questions: questionsToGrade,
          userAnswers: currentAnswers,
          certification: config.certification || 'DP-900',
          mode: config.mode,
          timeSpentSeconds: currentTimeSpent,
          userId: auth.currentUser?.uid,
        });
        attempt.id = currentAttemptId;
        attempt.attemptId = currentAttemptId;
      }

      // Synchronize flagged questions to global persistent review repository
      if (currentFlagged.size > 0) {
        await syncFlaggedQuestions(
          auth.currentUser?.uid,
          questionsToGrade,
          currentFlagged
        ).catch((e) => console.warn('[useExamSession] Sync review items failed:', e));
      }

      // Safe cleanup: delete local & cloud draft ONLY after submission success
      clearActiveExamSession();
      if (auth.currentUser?.uid) {
        deleteCloudExamDraft(auth.currentUser.uid);
      }

      onComplete(attempt, currentAnswers, currentFlagged);
    } catch (err: any) {
      console.error('[useExamSession] Submission error:', err);
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      alert('Falha ao conectar com o servidor para corrigir a prova. Suas respostas estão salvas. Verifique sua conexão e tente finalizar novamente.');
    }
  }, [questions, fullQuestions, config, onComplete, initial.isDebugMode]);

  const handleFinishRef = useRef(handleFinish);
  useEffect(() => {
    handleFinishRef.current = handleFinish;
  }, [handleFinish]);

  // Timer loop - mounted once, completely decoupled from handleFinish recreation
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeSpent((prev) => {
        const next = prev + 1;
        timeSpentRef.current = next;
        return next;
      });

      if (isTimed) {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            setTimeout(() => {
              alert('Tempo oficial esgotado! Seu simulado será finalizado.');
              handleFinishRef.current();
            }, 0);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isTimed]);

  const setAnswer = (val: UserAnswerValue) => {
    setUserAnswers((prev) => ({
      ...prev,
      [currentIndex]: val,
    }));
  };

  const toggleFlag = () => {
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(currentIndex)) {
        next.delete(currentIndex);
      } else {
        next.add(currentIndex);
      }
      return next;
    });
  };

  const checkAnswer = () => {
    setCheckedQuestions((prev) => new Set(prev).add(currentIndex));
  };

  const setCurrentIndex = useCallback(
    (targetOrUpdater: number | ((prev: number) => number)) => {
      setCurrentIndexState((prev) => {
        const next = typeof targetOrUpdater === 'function' ? targetOrUpdater(prev) : targetOrUpdater;
        if (next !== prev && next >= 0 && next < questions.length) {
          if (next > prev) {
            setNavigatedQuestions((navPrev) => new Set(navPrev).add(prev));
          }
          return next;
        }
        return prev;
      });
    },
    [questions.length]
  );

  const navigate = useCallback(
    (offset: number) => {
      setCurrentIndexState((prev) => {
        const next = prev + offset;
        if (next >= 0 && next < questions.length) {
          if (offset > 0) {
            setNavigatedQuestions((navPrev) => new Set(navPrev).add(prev));
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return next;
        }
        return prev;
      });
    },
    [questions.length]
  );

  return {
    attemptId: attemptIdRef.current,
    isSubmitting,
    currentQuestion: questions[currentIndex],
    currentIndex,
    totalQuestions: questions.length,
    userAnswers,
    currentAnswer: userAnswers[currentIndex],
    isFlagged: flaggedQuestions.has(currentIndex),
    isChecked: checkedQuestions.has(currentIndex),
    flaggedQuestions,
    navigatedQuestions,
    timeRemainingSeconds: timeRemaining,
    timeSpentSeconds: timeSpent,
    isDrawerOpen,
    setIsDrawerOpen,
    setAnswer,
    toggleFlag,
    checkAnswer,
    navigate,
    setCurrentIndex,
    finishExam: handleFinish,
  };
}
