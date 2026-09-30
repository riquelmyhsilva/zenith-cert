# Handoff Report: Investigation of `apps/web/src/screens/HubScreen.tsx` (Milestone 1)

## 1. Observation

### 1.1 Existing Component Implementation
**File:** `apps/web/src/screens/HubScreen.tsx` (Total lines: 388)

#### Props Interface (Lines 19–29):
```tsx
interface HubScreenProps {
  onStartExam: (config: ExamConfig) => void;
  activeSession?: ActiveExamSession | null;
  onResumeExam?: () => void;
  onDiscardSession?: () => void;
  onOpenAnalytics?: () => void;
  onOpenReview?: () => void;
  isAdmin?: boolean;
  allQuestions?: Question[];
  onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
}
```

#### State & Effects (Lines 42–104):
- Auth user from `useAuth()` (`user.uid`).
- Modals state:
  - `isCustomModalOpen`, `setIsCustomModalOpen`
  - `isDebugModalOpen`, `setIsDebugModalOpen`
  - `selectedExamForCustom`, `setSelectedExamForCustom`
  - `selectedExamForDebug`, `setSelectedExamForDebug`
- User statistics: `stats: { totalExams: 0, avgScore: 0, passRate: 0 }` (loaded via Firestore `exam_attempts` query).
- Review count: `reviewCount: { total: 0, pending: 0, resolved: 0 }` (loaded via `fetchUserReviewItems(user?.uid)`).
- Derived session variables: `answeredCount`, `totalCount`, `percent`, `flaggedCount`, `modeLabel`, `formattedTime`.
- Exam registry categorization:
  - `activeExams = EXAMS_REGISTRY.filter((e) => e.status === 'active')` (DP-900, DP-700, DP-600).
  - `comingSoonExams = EXAMS_REGISTRY.filter((e) => e.status === 'coming_soon')` (AZ-900, AI-900).

#### Layout Structure:
1. **Header Navigation (Lines 109–114):**
   - `<AppHeader currentTab="simulados" onNavigateRevisao={onOpenReview} onNavigateTelemetria={onOpenAnalytics} reviewPendingCount={reviewCount.pending} />`
2. **Banner & User Stats Bar (Lines 119–175):**
   - Headings: `"BANCO DE QUESTÕES OFICIAIS"`, `"Simulados de Certificação Cloud"`.
   - Stats metrics: `stats.totalExams` ("SIMULADOS CONCLUÍDOS"), `stats.avgScore%` ("MÉDIA GERAL"), `stats.passRate%` ("TAXA DE APROVAÇÃO").
   - Telemetry CTA: `button[data-testid="stats-to-analytics-btn"]` triggering `onOpenAnalytics`.
3. **Review Summary Card (Lines 178–222):**
   - Container: `div[data-testid="hub-review-card"]`.
   - Counter chip: `${reviewCount.pending} Pendente(s)` or `"Em dia"`.
   - Action button: `button[data-testid="hub-open-review-btn"]` triggering `onOpenReview`.
4. **Active Session Resumption Card (Lines 225–296):**
   - Rendered when `activeSession` is truthy.
   - Container: `div[data-testid="resumption-card"]`.
   - Resume action: `button[data-testid="resume-exam-btn"]` calling `onResumeExam`.
   - Discard action: `button[data-testid="discard-session-btn"]` calling `onDiscardSession`.
5. **Available Certifications Grid (Lines 299–323):**
   - Section header: `"EXAMES DISPONÍVEIS"`.
   - 2-column grid (`grid grid-cols-1 md:grid-cols-2 gap-6 mb-8`).
   - Mapped with active `ExamCard`:
     ```tsx
     {activeExams.map((exam) => (
       <ExamCard
         key={exam.id}
         exam={exam}
         questions={allQuestions}
         onStartExam={onStartExam}
         onCustomize={(e) => {
           setSelectedExamForCustom(e);
           setIsCustomModalOpen(true);
         }}
         isAdmin={isAdmin}
         onOpenDebug={(e) => {
           setSelectedExamForDebug(e);
           setIsDebugModalOpen(true);
         }}
       />
     ))}
     ```
6. **Coming Soon Grid (Lines 325–336):**
   - Section header: `"EM PREPARAÇÃO"`.
   - 2-column grid (`grid grid-cols-1 sm:grid-cols-2 gap-6`).
   - Mapped with coming soon `ExamCard`:
     ```tsx
     {comingSoonExams.map((exam) => (
       <ExamCard key={exam.id} exam={exam} />
     ))}
     ```
7. **Modals (Lines 340–384):**
   - `CustomExamModal` (opened by old card `onCustomize`).
   - `DebugExamSetup` (opened by old card `onOpenDebug`).

---

### 1.2 Callers and Test Dependencies

1. **`apps/web/src/App.tsx` (Lines 403–414):**
   ```tsx
   <HubScreen
     onStartExam={handleStartExam}
     activeSession={activeSession}
     onResumeExam={handleResumeExam}
     onDiscardSession={handleDiscardSession}
     onOpenAnalytics={() => setView('analytics')}
     onOpenReview={() => setView('review')}
     isAdmin={isAdmin}
     allQuestions={allQuestions}
     onStartDebugExam={handleStartDebugExam}
   />
   ```
2. **`apps/web/src/test/session-persistence-resume.test.tsx` (Lines 166–205):**
   - Directly tests `HubScreen`:
     - Null session: `expect(screen.queryByTestId('resumption-card')).toBeNull()`, `expect(screen.getByText('EXAMES DISPONÍVEIS')).toBeInTheDocument()`.
     - Active session: asserts `data-testid="resumption-card"`, clicks `data-testid="resume-exam-btn"`, clicks `data-testid="discard-session-btn"`.
3. **`apps/web/src/test/analytics-dashboard.test.tsx` (Lines 197–217):**
   - Directly tests `HubScreen`:
     - Clicks `data-testid="nav-to-analytics-btn"` in `AppHeader`.
     - Clicks `data-testid="stats-to-analytics-btn"` in the stats bar.
4. **`apps/web/src/test/review-navigation-integration.test.tsx` (Lines 69–88):**
   - Directly tests `HubScreen`:
     - Clicks `data-testid="nav-to-review-btn"` in `AppHeader`.
     - Clicks `data-testid="hub-open-review-btn"` in the review card banner.
5. **`apps/web/src/test/admin-debug-exam.test.tsx` (Lines 104–146):**
   - Directly tests `HubScreen`:
     - When `isAdmin={true}`: `expect(screen.getByTestId('start-debug-exam-btn')).toBeInTheDocument()`.
     - When `isAdmin={false}`: `expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull()`.
     - Clicks `start-debug-exam-btn`: verifies `DebugExamSetup` modal opens (`expect(screen.getByText('Simulado de Debug')).toBeInTheDocument()`).
6. **Peer Investigation (`teamwork_preview_explorer_m1_1/handoff.md`):**
   - Confirms `ExamCard.tsx` will remove all 5 direct action buttons (`start-official-exam-btn-*`, `start-study-exam-btn-*`, `customize-exam-btn-*`, `start-full-exam-btn-*`, `start-debug-exam-btn*`).
   - Active `ExamCard` will be a single clickable container triggering `onSelectExam(exam)`.

---

### 1.3 Baseline Verification
- Vitest suite (`npm run test --workspace=@zenith-cert/web`): 30 test files passed (231/231 tests).
- Monorepo build (`npm run build`): Completed in 23.17s with 0 errors across `@zenith-cert/shared`, `@zenith-cert/web`, and `@zenith-cert/functions`.

---

## 2. Logic Chain

1. **Integrating `onSelectExam` into `HubScreenProps`:**
   - Requirement `ORIGINAL_REQUEST.md § R1` and `PROJECT.md` contract define:
     - `ExamCard ↔ HubScreen`: `exam: ExamDefinition`, `questions?: Question[]`, `onSelectExam: (exam: ExamDefinition) => void`.
   - In `HubScreenProps`, `onSelectExam?: (exam: ExamDefinition) => void` must be added.
   - For `onStartExam`: make it optional (`onStartExam?: (config: ExamConfig) => void;`). This preserves backward compatibility for `App.tsx` and existing tests while avoiding compilation errors if omitted.
   - All other props (`activeSession`, `onResumeExam`, `onDiscardSession`, `onOpenAnalytics`, `onOpenReview`, `isAdmin`, `allQuestions`, `onStartDebugExam`) must remain supported.

2. **Passing `onSelectExam` to `ExamCard`:**
   - For `activeExams`:
     ```tsx
     {activeExams.map((exam) => (
       <ExamCard
         key={exam.id}
         exam={exam}
         questions={allQuestions}
         onSelectExam={onSelectExam}
       />
     ))}
     ```
   - For `comingSoonExams`:
     ```tsx
     {comingSoonExams.map((exam) => (
       <ExamCard key={exam.id} exam={exam} />
     ))}
     ```
   - Legacy button props (`onStartExam`, `onCustomize`, `isAdmin`, `onOpenDebug`) should no longer be passed to `ExamCard` because the clean card design in Milestone 1 eliminates all buttons inside the card.

3. **Preserving Header, Stats Bar, Review Card, and Resumption Banner:**
   - The test suites `analytics-dashboard.test.tsx`, `review-navigation-integration.test.tsx`, and `session-persistence-resume.test.tsx` depend on exact IDs and components:
     - `AppHeader`: `nav-to-analytics-btn`, `nav-to-review-btn`.
     - Stats bar: `stats-to-analytics-btn`, `SIMULADOS CONCLUÍDOS`, `MÉDIA GERAL`, `TAXA DE APROVAÇÃO`.
     - Review summary card: `hub-review-card`, `hub-open-review-btn`.
     - Active session resumption card: `resumption-card`, `resume-exam-btn`, `discard-session-btn`.
   - These components do not depend on exam card action buttons and must remain structurally intact.

4. **Handling the Admin Debug Entry in `HubScreen` (Resolving Test Conflict):**
   - In the legacy code, `ExamCard` rendered `start-debug-exam-btn` when `isAdmin={true}`.
   - In Milestone 1, `ExamCard` removes all direct action buttons (including `start-debug-exam-btn`).
   - However, `apps/web/src/test/admin-debug-exam.test.tsx` tests `<HubScreen isAdmin={true} ... />` directly and expects `screen.getByTestId('start-debug-exam-btn')` to exist in `HubScreen`.
   - **Solution:** Place an Admin Debug banner/card directly in `HubScreen` (above the available certifications grid) when `isAdmin={true}`.
     - Contains `data-testid="start-debug-exam-btn"`.
     - On click: triggers `setIsDebugModalOpen(true)` and renders `<DebugExamSetup />`.
     - When `isAdmin={false}`: omitted entirely.
   - This cleanly decouples `ExamCard` (keeping it button-free) while maintaining 100% test passing in `admin-debug-exam.test.tsx`.

5. **Transition for `CustomExamModal`:**
   - Because `ExamCard` no longer has a "Personalizar" button, `CustomExamModal` is no longer invoked from cards.
   - In Milestone 2 (`ExamDetailScreen`), custom exam configuration is handled on the dedicated certification screen.
   - `CustomExamModal` can either remain dormant in `HubScreen` or be removed if unused. Keeping it dormant or removing it does not affect any existing tests.

---

## 3. Caveats

1. **Temporary State before Milestone 3:**
   - Milestone 1 only refactors `ExamCard.tsx` and `HubScreen.tsx`.
   - `App.tsx` router integration occurs in Milestone 3. Therefore, before Milestone 3 is implemented, clicking a card will call `onSelectExam?.(exam)`. If `App.tsx` does not yet pass `onSelectExam`, the click safely does nothing.
2. **Admin Debug Location:**
   - In Milestone 1, rendering the admin debug trigger in `HubScreen` preserves existing tests. When `ExamDetailScreen` is built in Milestone 2/3, admin debug will also be accessible per certification from the dedicated detail screen.
3. **No Breaking Changes to Shared Types:**
   - No modifications to `@zenith-cert/shared` are required for Milestone 1.

---

## 4. Conclusion & Recommended Implementation

### 4.1 Recommended `HubScreen.tsx` Implementation
```tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { AppHeader } from '../components/layout/AppHeader';
import { ExamCard } from '../components/ui/ExamCard';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  EXAMS_REGISTRY,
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
  onStartExam: _onStartExam,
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
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);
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
              <div className="w-10 h-10 rounded-badge bg-surface-secondary border border-border-strong flex items-center justify-center text-lg shrink-0">
                🐛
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
              <span>🐛</span>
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
```

---

### 4.2 Recommended Unit / Integration Test for HubScreen (`apps/web/src/test/hub-screen.test.tsx`)
```tsx
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HubScreen } from '../screens/HubScreen';
import { EXAMS_REGISTRY } from '@zenith-cert/shared';

// Mock auth
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'user-123' }, loading: false, isAdmin: false }),
}));

vi.mock('../lib/firebase', () => ({ db: {} }));

describe('HubScreen Component', () => {
  it('renders active and coming soon exam sections', () => {
    render(<HubScreen onSelectExam={vi.fn()} />);

    expect(screen.getByText('EXAMES DISPONÍVEIS')).toBeInTheDocument();
    expect(screen.getByText('EM PREPARAÇÃO')).toBeInTheDocument();

    // Active exams
    expect(screen.getByTestId('exam-card-dp-900')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-dp-600')).toBeInTheDocument();

    // Coming soon exams
    expect(screen.getByTestId('exam-card-az-900')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-ai-900')).toBeInTheDocument();
  });

  it('triggers onSelectExam when clicking an active exam card', () => {
    const onSelectExam = vi.fn();
    render(<HubScreen onSelectExam={onSelectExam} />);

    const dp700Card = screen.getByTestId('exam-card-dp-700');
    fireEvent.click(dp700Card);

    expect(onSelectExam).toHaveBeenCalledTimes(1);
    expect(onSelectExam).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'DP-700', status: 'active' })
    );
  });

  it('preserves header, stats bar, and review summary cards', () => {
    const onOpenAnalytics = vi.fn();
    const onOpenReview = vi.fn();

    render(
      <HubScreen
        onSelectExam={vi.fn()}
        onOpenAnalytics={onOpenAnalytics}
        onOpenReview={onOpenReview}
      />
    );

    expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();
    expect(screen.getByTestId('stats-to-analytics-btn')).toBeInTheDocument();
    expect(screen.getByTestId('hub-review-card')).toBeInTheDocument();
  });

  it('renders admin debug entry only when isAdmin is true', () => {
    const { rerender } = render(<HubScreen onSelectExam={vi.fn()} isAdmin={false} />);
    expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull();

    rerender(<HubScreen onSelectExam={vi.fn()} isAdmin={true} />);
    expect(screen.getByTestId('start-debug-exam-btn')).toBeInTheDocument();
  });
});
```

---

## 5. Verification Method

### 5.1 Automated Verification Commands
1. Run Vitest across all web test suites:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   **Expected result:** All 30 existing test files (plus updated `exam-card.test.tsx` and new `hub-screen.test.tsx`) pass 100%. Specifically verify:
   - `apps/web/src/test/session-persistence-resume.test.tsx` passes without changes.
   - `apps/web/src/test/analytics-dashboard.test.tsx` passes without changes.
   - `apps/web/src/test/review-navigation-integration.test.tsx` passes without changes.
   - `apps/web/src/test/admin-debug-exam.test.tsx` passes without changes.
   - `apps/web/src/test/exam-card.test.tsx` passes with updated clean card assertions.

2. Run full TypeScript and Vite build:
   ```bash
   npm run build
   ```
   **Expected result:** TypeScript typecheck (`tsc -b`) and Vite production bundling exit with code 0.

### 5.2 Manual / Code Review Verification
1. Inspect `apps/web/src/screens/HubScreen.tsx`:
   - `HubScreenProps` contains `onSelectExam?: (exam: ExamDefinition) => void`.
   - `onStartExam?: (config: ExamConfig) => void` is optional.
   - Active exams render `<ExamCard exam={exam} questions={allQuestions} onSelectExam={onSelectExam} />`.
   - No direct action button props are passed to `ExamCard`.
   - `AppHeader`, stats bar, review card, and resumption card retain exact attributes and markup.
   - Admin debug banner renders conditionally on `isAdmin={true}` with `data-testid="start-debug-exam-btn"`.

### 5.3 Invalidation Conditions
- If an active `ExamCard` retains immediate launch buttons (`start-official-exam-btn-*`), this violates Requirement R1.
- If clicking an active card fails to invoke `onSelectExam`, navigation to `ExamDetailScreen` in Milestone 3 will not trigger.
- If `start-debug-exam-btn` is absent when `isAdmin={true}`, `admin-debug-exam.test.tsx` fails.
- If `stats-to-analytics-btn` or `hub-open-review-btn` are renamed or removed, `analytics-dashboard.test.tsx` or `review-navigation-integration.test.tsx` fail.
