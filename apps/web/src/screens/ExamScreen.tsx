import React, { useRef, useEffect, useState } from 'react';
import type { Question, ExamConfig, ExamAttempt, UserAnswersMap } from '@zenith-cert/shared';
import { useExamSession, evaluateQuestionAnswer } from '../hooks/useExamSession';
import {
  clearActiveExamSession,
  saveCloudExamDraft,
  deleteCloudExamDraft,
  type ActiveExamSession,
} from '../lib/sessionStorage';
import { auth } from '../lib/firebase';
import { ExamHeader } from '../components/exam/ExamHeader';
import { ExamFooter } from '../components/exam/ExamFooter';
import { ExitConfirmationModal } from '../components/exam/ExitConfirmationModal';
import { CaseStudyPanel } from '../components/exam/CaseStudyPanel';
import { QuestionNavigatorDrawer } from '../components/exam/QuestionNavigatorDrawer';
import { SingleChoiceQuestion } from '../components/questions/SingleChoiceQuestion';
import { MultipleChoiceQuestion } from '../components/questions/MultipleChoiceQuestion';
import { DropdownQuestion } from '../components/questions/DropdownQuestion';
import { YesNoGridQuestion } from '../components/questions/YesNoGridQuestion';
import { DragAndDropQuestion } from '../components/questions/DragAndDropQuestion';
import { AdminReviewToggle } from '../components/ui/AdminReviewToggle';
import { AdminVerifyToggle } from '../components/ui/AdminVerifyToggle';
import { AdminEditQuestionButton } from '../components/ui/AdminEditQuestionButton';
import { ReportFeedbackButton } from '../components/ui/ReportFeedbackButton';

interface ExamScreenProps {
  questions: Question[];
  fullQuestions?: Question[];
  config: ExamConfig;
  isAdmin?: boolean;
  onExit: () => void;
  onComplete: (
    attempt: ExamAttempt,
    userAnswers: UserAnswersMap,
    flaggedQuestions: Set<number>
  ) => void;
}

export const ExamScreen: React.FC<ExamScreenProps> = ({
  questions,
  fullQuestions,
  config,
  isAdmin = false,
  onExit,
  onComplete,
}) => {
  const session = useExamSession(questions, config, onComplete, fullQuestions);
  const mainContentRef = useRef<HTMLElement | null>(null);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [, setForceUpdate] = useState(0);

  const {
    attemptId,
    isSubmitting,
    currentQuestion,
    currentIndex,
    totalQuestions,
    userAnswers,
    currentAnswer,
    isFlagged,
    isChecked,
    flaggedQuestions,
    navigatedQuestions,
    timeRemainingSeconds,
    timeSpentSeconds,
    isDrawerOpen,
    setIsDrawerOpen,
    setAnswer,
    toggleFlag,
    checkAnswer,
    navigate,
    setCurrentIndex,
    finishExam,
  } = session;

  // Reset scroll to top of content container when question changes
  useEffect(() => {
    if (mainContentRef.current) {
      if (typeof mainContentRef.current.scrollTo === 'function') {
        mainContentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        mainContentRef.current.scrollTop = 0;
      }
    }
  }, [currentIndex]);

  const isStudyMode = config.mode === 'study';
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const isFirstQuestion = currentIndex === 0;

  const progressPercent = totalQuestions > 0 ? (navigatedQuestions.size / totalQuestions) * 100 : 0;

  const typeLabels: Record<string, string> = {
    single_choice: 'Escolha única',
    multiple_choice: 'Múltipla escolha',
    dropdown: 'Menu suspenso',
    yes_no_grid: 'Grade Sim / Não',
    drag_and_drop: 'Arrastar e soltar',
  };

  const isCurrentCorrect = isChecked && evaluateQuestionAnswer(currentQuestion, currentAnswer);

  const handlePromptFinish = () => {
    if (isSubmitting) return;
    const unanswered = totalQuestions - Object.keys(userAnswers).length;
    let msg = 'Deseja finalizar o simulado e gerar seu relatório oficial de desempenho?';
    if (unanswered > 0) {
      msg = `Atenção: Você ainda possui ${unanswered} questão(ões) não respondida(s). Deseja finalizar mesmo assim?`;
    }
    if (window.confirm(msg)) {
      finishExam();
    }
  };

  const handleOpenExitModal = () => {
    if (isSubmitting) return;
    setIsExitModalOpen(true);
  };

  const handleSaveAndExit = () => {
    if (!config.isDebugMode && auth.currentUser?.uid) {
      const currentDraft: ActiveExamSession = {
        attemptId,
        questions,
        fullQuestions: fullQuestions || questions,
        config,
        isDebugMode: Boolean(config.isDebugMode),
        currentIndex,
        userAnswers,
        flaggedIndices: Array.from(flaggedQuestions),
        checkedIndices: Array.from(isChecked ? [currentIndex] : []),
        navigatedIndices: Array.from(navigatedQuestions),
        timeSpent: timeSpentSeconds,
        timeRemaining: timeRemainingSeconds,
        savedAt: Date.now(),
      };
      saveCloudExamDraft(auth.currentUser.uid, currentDraft);
    }
    setIsExitModalOpen(false);
    onExit();
  };

  const handleDiscardAndExit = () => {
    clearActiveExamSession();
    if (!config.isDebugMode && auth.currentUser?.uid) {
      deleteCloudExamDraft(auth.currentUser.uid);
    }
    setIsExitModalOpen(false);
    onExit();
  };

  const handleCancelExit = () => {
    setIsExitModalOpen(false);
  };

  return (
    <div className="flex flex-col h-screen h-[100dvh] bg-surface overflow-hidden">
      {/* Fixed Top Header with integrated sticky Progress Bar */}
      <ExamHeader
        certification={config.certification || 'DP-900'}
        mode={config.mode}
        timeRemainingSeconds={config.mode === 'official' ? timeRemainingSeconds : undefined}
        timeSpentSeconds={timeSpentSeconds}
        currentQuestionIndex={currentIndex}
        totalQuestions={totalQuestions}
        progressPercent={progressPercent}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onExit={handleOpenExitModal}
      />

      {/* Main Content Area */}
      <main
        ref={mainContentRef}
        tabIndex={-1}
        className="flex-1 w-full overflow-y-auto outline-none bg-surface"
        style={{ minHeight: 'calc(100dvh - 128px)' }}
      >
        <div
          className={`w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-32 md:pb-36 flex flex-col md:flex-row gap-6 min-h-full items-start justify-center ${
            currentQuestion.scenarioText ? 'max-w-7xl' : 'max-w-3xl'
          }`}
        >
          {/* Optional Case Study Panel */}
          <CaseStudyPanel
            scenarioText={currentQuestion.scenarioText}
            stepInfo={currentQuestion.scenarioStep}
          />

          {/* Question Content Column */}
          <div className="flex-1 flex justify-center w-full">
            <div className="w-full max-w-[760px] bg-surface border border-outline rounded-card p-6 md:p-8">
            {/* Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-outline">
              <div className="flex flex-wrap items-center gap-2">
                {config.isDebugMode && (
                  <span
                    data-testid="exam-debug-mode-badge"
                    className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-badge bg-warning-container border border-warning text-warning-text"
                    title="Simulado em Modo de Debug Administrativo"
                  >
                    DEBUG
                  </span>
                )}
                <span className="font-sans text-xs font-medium px-2.5 py-0.5 rounded-badge bg-surface-subtle border border-outline text-text-secondary">
                  {currentQuestion.topic || 'Conceitos gerais'}
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  {typeLabels[currentQuestion.questionType] || 'Questão'}
                </span>
                {isAdmin && currentQuestion.sourceQuestionNumber !== undefined && (
                  <span
                    data-testid="admin-debug-source"
                    className="font-mono text-xs font-medium px-2 py-0.5 rounded-badge bg-surface border border-outline text-text-secondary flex items-center gap-1"
                    title="Número da questão na fonte original de extração (Admin Debug)"
                  >
                    <span className="text-[10px]">Fonte:</span>
                    <span className="text-text-primary tabular-nums">Q#{currentQuestion.sourceQuestionNumber}</span>
                  </span>
                )}
              </div>
              {isAdmin && currentQuestion.id && (
                <div className="flex items-center gap-1.5">
                  <AdminReviewToggle
                    questionId={currentQuestion.id}
                    certification={currentQuestion.certification || 'DP-900'}
                    needsReview={currentQuestion.needsReview}
                    onToggle={(val) => {
                      currentQuestion.needsReview = val;
                    }}
                  />
                  <AdminVerifyToggle
                    questionId={currentQuestion.id}
                    certification={currentQuestion.certification || 'DP-900'}
                    verifiedByAdmin={currentQuestion.verifiedByAdmin}
                    onToggle={(val) => {
                      currentQuestion.verifiedByAdmin = val;
                    }}
                  />
                  <AdminEditQuestionButton
                    question={currentQuestion}
                    certification={currentQuestion.certification || 'DP-900'}
                    onSaved={(updated) => {
                      if (!updated.imageUrl) {
                        delete currentQuestion.imageUrl;
                        delete currentQuestion.imageAlt;
                      }
                      Object.assign(currentQuestion, updated);
                      setForceUpdate((c) => c + 1);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Statement Text */}
            <div className="font-sans text-base font-normal leading-relaxed text-text-primary mb-6 max-w-prose whitespace-pre-line">
              {currentQuestion.questionText}
            </div>

            {/* Optional Statement Image */}
            {currentQuestion.imageUrl && (
              <div className="my-5 flex justify-center sm:justify-start" data-testid="question-image-container">
                <img
                  src={currentQuestion.imageUrl}
                  alt={currentQuestion.imageAlt || currentQuestion.questionText.slice(0, 120)}
                  data-testid="question-image"
                  className="max-w-full h-auto max-h-[480px] object-contain rounded border border-border bg-surface"
                />
              </div>
            )}

            {/* Interaction Body by Type */}
            <div className="mb-6">
              {currentQuestion.questionType === 'single_choice' && (
                <SingleChoiceQuestion
                  question={currentQuestion}
                  value={currentAnswer as string}
                  onChange={(val) => setAnswer(val)}
                  showFeedback={isChecked}
                />
              )}

              {currentQuestion.questionType === 'multiple_choice' && (
                <MultipleChoiceQuestion
                  question={currentQuestion}
                  value={(currentAnswer as string[]) || []}
                  onChange={(val) => setAnswer(val)}
                  showFeedback={isChecked}
                />
              )}

              {currentQuestion.questionType === 'dropdown' && (
                <DropdownQuestion
                  question={currentQuestion}
                  value={(currentAnswer as Record<string, string>) || {}}
                  onChange={(val) => setAnswer(val)}
                  showFeedback={isChecked}
                />
              )}

              {currentQuestion.questionType === 'yes_no_grid' && (
                <YesNoGridQuestion
                  question={currentQuestion}
                  value={(currentAnswer as Record<string, 'Yes' | 'No'>) || {}}
                  onChange={(val) => setAnswer(val)}
                  showFeedback={isChecked}
                />
              )}

              {currentQuestion.questionType === 'drag_and_drop' && (
                <DragAndDropQuestion
                  question={currentQuestion}
                  value={(currentAnswer as Record<string, string>) || {}}
                  onChange={(val) => setAnswer(val)}
                  showFeedback={isChecked}
                />
              )}
            </div>

            {/* Study Mode Explanation Box */}
            {isChecked && (
              <div className="mt-6 p-4 bg-surface-subtle border border-outline rounded-card">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`font-sans text-xs font-semibold px-2 py-0.5 rounded-badge ${
                      isCurrentCorrect
                        ? 'bg-success-container text-success-on-container'
                        : 'bg-error-container text-error-on-container'
                    }`}
                  >
                    {isCurrentCorrect ? 'Resposta correta' : 'Resposta incorreta'}
                  </span>
                  <span className="font-display text-sm font-semibold text-text-primary">
                    Explicação
                  </span>
                </div>
                <div
                  data-testid="study-mode-explanation"
                  className="font-sans text-sm text-text-primary leading-relaxed whitespace-pre-line"
                >
                  {currentQuestion.explanation || 'Nenhuma explicação adicional disponível.'}
                </div>
              </div>
            )}

            {/* Question Feedback Utility Button */}
            {currentQuestion.id && (
              <div className="mt-4 flex items-center justify-end">
                <ReportFeedbackButton questionId={currentQuestion.id} size="sm" />
              </div>
            )}
            </div>

          </div>
        </div>
      </main>

      {/* Fixed Bottom Action Bar */}
      <ExamFooter
        isFlagged={isFlagged}
        isFirstQuestion={isFirstQuestion}
        isLastQuestion={isLastQuestion}
        isStudyMode={isStudyMode}
        isChecked={isChecked}
        isSubmitting={isSubmitting}
        onToggleFlag={toggleFlag}
        onPrev={() => navigate(-1)}
        onNext={() => navigate(1)}
        onFinish={handlePromptFinish}
        onCheckAnswer={isStudyMode ? checkAnswer : undefined}
      />

      {/* Question Navigator Drawer */}
      <QuestionNavigatorDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        totalQuestions={totalQuestions}
        currentIndex={currentIndex}
        userAnswers={userAnswers}
        flaggedQuestions={flaggedQuestions}
        onSelectQuestion={(idx) => setCurrentIndex(idx)}
        onFinish={handlePromptFinish}
      />

      {/* Exit Confirmation Modal */}
      <ExitConfirmationModal
        isOpen={isExitModalOpen}
        onClose={handleCancelExit}
        onSaveAndExit={handleSaveAndExit}
        onDiscardAndExit={handleDiscardAndExit}
        answeredCount={Object.keys(userAnswers).length}
        totalQuestions={totalQuestions}
      />
    </div>
  );
};
