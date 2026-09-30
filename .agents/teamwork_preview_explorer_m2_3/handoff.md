# Handoff Report: Milestone 2 — Functional Specifications, Test Requirements, Interface Contracts & Mode Triggering for `ExamDetailScreen.tsx`

- **Agent**: Explorer 3 (`teamwork_preview_explorer_m2_3`)
- **Working Directory**: `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3`
- **Milestone**: M2 (Dedicated Exam Detail & Mode Setup Screen)
- **Target Component**: `apps/web/src/screens/ExamDetailScreen.tsx`
- **Status**: COMPLETE

---

## 1. Observation

Direct observations from inspecting the codebase, types, existing test suites, and project requirements:

### 1.1 Interface Contract & Props for `ExamDetailScreenProps`
From `/home/rx/Documents/zenith-cert/PROJECT.md` (lines 49–65) and `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md` (lines 15–28):

```typescript
export interface ExamDetailScreenProps {
  exam: ExamDefinition;
  questions?: Question[];
  activeSession?: ActiveExamSession | null;
  onResumeExam?: () => void;
  onDiscardSession?: () => void;
  onStartExam: (config: ExamConfig) => void;
  onReturnHub: () => void;
  isAdmin?: boolean;
  onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
}
```

Detailed type origins:
- **`ExamDefinition`**: Exported from `@zenith-cert/shared` (defined in `packages/shared/src/exam-registry.ts:8-20`):
  ```typescript
  export interface ExamDefinition {
    id: string;
    provider: string;
    title: string;
    description: string;
    status: 'active' | 'coming_soon';
    badge: string;
    officialConfig: {
      questionCount: number;
      timeLimitMinutes: number;
    };
    topics: ExamTopicDefinition[];
  }
  ```
- **`Question`**: Exported from `@zenith-cert/shared` (defined in `packages/shared/src/question-schemas.ts:187`), union of question types (`single_choice`, `multiple_choice`, `dropdown`, `yes_no_grid`, `drag_and_drop`).
- **`ExamConfig`**: Exported from `@zenith-cert/shared` (defined in `packages/shared/src/question-schemas.ts:291-298`):
  ```typescript
  export interface ExamConfig {
    mode: "official" | "study" | "full";
    timeLimitMinutes: number;
    certification?: string;
    topic?: string | null;
    count?: number;
    isDebugMode?: boolean;
  }
  ```
- **`ActiveExamSession`**: Defined in `apps/web/src/lib/sessionStorage.ts` (lines 7–21):
  ```typescript
  export interface ActiveExamSession {
    attemptId?: string;
    questions: Question[];
    fullQuestions: Question[];
    config: ExamConfig;
    currentIndex: number;
    userAnswers: UserAnswersMap;
    flaggedIndices: number[];
    checkedIndices: number[];
    navigatedIndices?: number[];
    timeSpent: number;
    timeRemaining: number;
    savedAt: number;
    isDebugMode?: boolean;
  }
  ```
- **Action Callbacks**:
  - `onReturnHub: () => void`: Invoked when user navigates back to the Hub screen.
  - `onStartExam: (config: ExamConfig) => void`: Invoked when user initiates any of the 3 execution modes.
  - `onResumeExam?: () => void`: Invoked when user clicks to resume a paused exam session.
  - `onDiscardSession?: () => void`: Invoked when user clicks to discard a paused session.
  - `onStartDebugExam?: (questions: Question[], config: ExamConfig) => void`: Invoked when an administrator launches a debug exam session.
- **Flags**:
  - `isAdmin?: boolean`: Controls visibility and access to admin-only debug exam features.

### 1.2 Required Test IDs and Triggers
Synthesizing `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_INFRA.md`, and `SCOPE.md`, the following `data-testid` attributes and triggers are required:

| Test ID | Element / Role | Trigger / Event | Expected Action |
|---|---|---|---|
| `data-testid="return-to-hub-btn"` | Button in top navigation bar | `onClick` | Invokes `onReturnHub()` to navigate back to Hub screen |
| `data-testid="start-official-mode-btn"` | Primary button in Modo Oficial card | `onClick` | Invokes `onStartExam` with official mode config |
| `data-testid="start-study-mode-btn"` | Primary button in Modo Prática card | `onClick` | Invokes `onStartExam` with study mode config |
| `data-testid="start-custom-mode-btn"` | Action button in Modo Personalizado | `onClick` | Invokes `onStartExam` with custom mode config (topic, count, mode) |
| `data-testid="resume-exam-btn"` | Primary action in active session alert | `onClick` | Invokes `onResumeExam()` |
| `data-testid="discard-session-btn"` | Secondary action in active session alert | `onClick` | Invokes `onDiscardSession()` |
| `data-testid="start-debug-exam-btn"` | Admin trigger (only if `isAdmin: true`) | `onClick` | Opens `DebugExamSetup` dialog or calls `onStartDebugExam` |
| `data-testid="resumption-card"` | Active session alert container | Render | Visible only when matching active session exists for current exam |
| `data-testid="custom-topic-select"` | Domain filter select in custom mode | `onChange` | Updates selected topic filter (`'all'` or `topic.id`) |
| `data-testid="custom-count-select"` | Question count select in custom mode | `onChange` | Updates selected question count (`15`, `30`, standard, `'all'`) |
| `data-testid="custom-mode-select"` | Feedback mode select in custom mode | `onChange` | Updates resolution mode (`'study'` vs `'official'`) |

### 1.3 Existing Test Suite Baseline & Testing Conventions
1. **Current Test Status**:
   - Running `npm run test --workspace=@zenith-cert/web` executes 30 test suites with **231 passing tests, 0 failures**.
   - Running `npm run build` compiles all workspaces (`@zenith-cert/shared`, `@zenith-cert/web`, `@zenith-cert/functions`) cleanly in 4.28s.
2. **Component Testing Patterns in `apps/web/src/test/`**:
   - `session-persistence-resume.test.tsx` (lines 166–206):
     - Renders screen/banner with `activeSession`.
     - Queries `screen.getByTestId('resumption-card')`.
     - Verifies text: `screen.getByText(/SESSÃO PAUSADA/i)`, `screen.getByText(/1 de 2 questões respondidas \(50%\)/i)`, `screen.getByText('Tempo:')`, `screen.getByText('02:30')`.
     - Fires `fireEvent.click(screen.getByTestId('resume-exam-btn'))` and asserts `expect(onResume).toHaveBeenCalledTimes(1)`.
     - Fires `fireEvent.click(screen.getByTestId('discard-session-btn'))` and asserts `expect(onDiscard).toHaveBeenCalledTimes(1)`.
   - `exam-card.test.tsx` (lines 31–83):
     - Fires `fireEvent.click(screen.getByTestId(...))` and validates exact parameters passed to `onStartExam`:
       `expect(onStartExam).toHaveBeenCalledWith({ mode: 'official', timeLimitMinutes: 90, certification: 'DP-700', count: 45 })`.
   - `admin-debug-exam.test.tsx` (lines 105–148):
     - Verifies `screen.getByTestId('start-debug-exam-btn')` is present when `isAdmin: true`.
     - Verifies `expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull()` when `isAdmin: false`.
     - Verifies clicking `start-debug-exam-btn` opens the configuration modal.

### 1.4 Exact Parameter Structures for `onStartExam(config)`
Across all 3 execution modes, `onStartExam` expects an object conforming to `ExamConfig`:

#### Mode 1: Modo Simulado Oficial
- **Concept**: Time-pressured official simulation matching vendor exam conditions; questions sanitized, no immediate answers or explanations during execution.
- **Exact Call**:
  ```typescript
  onStartExam({
    mode: 'official',
    timeLimitMinutes: exam.officialConfig.timeLimitMinutes, // e.g. 90 for DP-700, 60 for DP-900
    count: exam.officialConfig.questionCount, // e.g. 45 for DP-700, 40 for DP-900
    certification: exam.id, // e.g. 'DP-700'
  });
  ```

#### Mode 2: Modo Prática / Estudo
- **Concept**: Self-paced study mode with untimed execution and immediate per-question validation, answer reveal, and pedagogical justifications.
- **Exact Call**:
  ```typescript
  onStartExam({
    mode: 'study',
    timeLimitMinutes: 0, // untimed
    count: exam.officialConfig.questionCount, // e.g. 45 for DP-700, 40 for DP-900
    certification: exam.id, // e.g. 'DP-700'
  });
  ```

#### Mode 3: Modo Personalizado (Custom Mode)
- **Concept**: User configures specific domains/topics, questions count, and execution format (timed official or study feedback).
- **Exact Call**:
  ```typescript
  onStartExam({
    mode: customMode, // 'study' | 'official'
    timeLimitMinutes: customMode === 'official' ? exam.officialConfig.timeLimitMinutes : 0,
    certification: exam.id, // e.g. 'DP-700'
    topic: customTopic === 'all' ? null : customTopic, // null or topic string ID
    count: customCount === 'all' ? totalAvailableCount : parseInt(customCount, 10),
  });
  ```

### 1.5 Active Session Alert UI Requirements
Inspecting `HubScreen.tsx` (lines 225–295) and `SCOPE.md` (lines 39–43):
- **Display Condition**:
  ```typescript
  const hasActiveSessionForThisExam = Boolean(
    activeSession &&
    (activeSession.config?.certification || '').trim().toUpperCase() === exam.id.trim().toUpperCase()
  );
  ```
- **UI Breakdown**:
  1. **Container**: `data-testid="resumption-card"` with distinct border (`border-2 border-border-strong`), padding, and shadow.
  2. **Top Row**:
     - Exam badge chip: `activeSession.config.certification || exam.badge`
     - Mode indicator chip: `activeSession.config.mode === 'study' ? 'MODO PRÁTICA' : 'MODO SIMULADO'`
     - Status badge: `'SESSÃO PAUSADA'` (using `bg-review-tint text-review-text`)
     - Time spent counter: `Tempo: MM:SS` (formatted from `activeSession.timeSpent`)
     - Flagged questions counter (if `> 0`): `Revisão: X`
  3. **Progress Row**:
     - Label: `Progresso da tentativa anterior:`
     - Text metrics: `${answeredCount} de ${totalCount} questões respondidas (${percent}%)`
     - Progress bar track: `h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden`
     - Progress bar fill: `h-full bg-text-primary transition-all duration-150` with width `style={{ width: `${percent}%` }}`
  4. **Action Buttons**:
     - Resume button: `data-testid="resume-exam-btn"`, label `"Retomar Simulado Pausado"`, triggers `onResumeExam()`.
     - Discard button: `data-testid="discard-session-btn"`, label `"Descartar sessão"`, triggers `onDiscardSession()`.

---

## 2. Logic Chain

1. **Direct Model Consumption**:
   - `ExamDetailScreen` is given `exam: ExamDefinition` as its source of truth.
   - From `exam`, the screen directly renders provider, badge, title, detailed description, official question count (`exam.officialConfig.questionCount`), and official duration (`exam.officialConfig.timeLimitMinutes`).
   - Official domains are rendered from `exam.topics`, where each topic has `label`, `id`, and official weight (`Math.round(t.officialWeight * 100)}%`).

2. **Dynamic Question Counts via `computeExamTopicCounts`**:
   - Passing `questions || []` and `exam` to `computeExamTopicCounts` produces `{ total, byTopic }`.
   - `total` provides the live total count of available questions in the question bank for this certification.
   - `byTopic[t.id]` provides the question count for each domain topic.
   - Safe fallback `byTopic[t.id] ?? 0` prevents any `undefined` rendering when a topic has 0 questions in bank.

3. **Active Session Isolation**:
   - A user may have an active session for `DP-900` while visiting `/simulados/dp-700`.
   - The alert MUST NOT display if `activeSession.config.certification` does not match `exam.id`.
   - Normalizing with `.trim().toUpperCase()` guarantees robust case-insensitive matching.
   - When matching, the alert provides full contextual awareness (answered questions, progress bar, time spent, flagged items) and immediate resume or discard options.

4. **Mode Triggering Reliability**:
   - Mode 1 (Oficial) and Mode 2 (Prática) have fixed official parameters, guaranteeing zero configuration friction for standard user flows.
   - Mode 3 (Personalizado) exposes domain filter and question count options directly on the screen or via embedded dialog.
   - Passing `null` for `topic` when "Todos os Domínios" is selected ensures `generateExamSet` samples questions across all domains proportionally.

5. **Admin Debug Capability**:
   - When `isAdmin === true`, the screen renders `data-testid="start-debug-exam-btn"`.
   - Clicking it either opens `DebugExamSetup` or triggers `onStartDebugExam`, preserving administrative test and verification capabilities.

---

## 3. Caveats

1. **`ActiveExamSession` Import Path**:
   - `ActiveExamSession` is located in `apps/web/src/lib/sessionStorage.ts`. It is NOT exported from `@zenith-cert/shared`.
2. **`passingScore` Absence in `officialConfig`**:
   - `ExamDefinition.officialConfig` defines only `questionCount` and `timeLimitMinutes`. Microsoft standard passing score (70% / 700) should be displayed as a static informational text if desired, rather than accessed dynamically on `officialConfig`.
3. **Icons & Styling**:
   - `lucide-react` is NOT installed in `apps/web`. All icons MUST use inline `<svg>` elements with `viewBox="0 0 24 24"` or unicode characters (`←`, `→`, `✔`, `✖`).
4. **Questions Loading State**:
   - When landing directly on an exam URL (e.g. `/simulados/dp-700`), `questions` might initially be undefined or empty while React Query finishes fetching. `questions || []` prevents runtime errors.

---

## 4. Conclusion

The functional specifications, interface contracts, test IDs, and mode configurations for Milestone 2 (`ExamDetailScreen.tsx`) are completely defined, verified against the existing 231 tests and monorepo build, and ready for implementation.

### Complete Implementation Reference for `apps/web/src/screens/ExamDetailScreen.tsx`:

```typescript
import React, { useState, useMemo } from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';
import { DebugExamSetup } from '../components/ui/DebugExamSetup';

export interface ExamDetailScreenProps {
  exam: ExamDefinition;
  questions?: Question[];
  activeSession?: ActiveExamSession | null;
  onResumeExam?: () => void;
  onDiscardSession?: () => void;
  onStartExam: (config: ExamConfig) => void;
  onReturnHub: () => void;
  isAdmin?: boolean;
  onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
}

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({
  exam,
  questions = [],
  activeSession,
  onResumeExam,
  onDiscardSession,
  onStartExam,
  onReturnHub,
  isAdmin = false,
  onStartDebugExam,
}) => {
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);

  // Custom mode state
  const defaultCount = exam.officialConfig?.questionCount || 40;
  const [customTopic, setCustomTopic] = useState('all');
  const [customCount, setCustomCount] = useState(String(defaultCount));
  const [customMode, setCustomMode] = useState<'study' | 'official'>('study');

  // Compute live question counts
  const { total: availableTotal, byTopic } = useMemo(
    () => computeExamTopicCounts(questions, exam),
    [questions, exam]
  );

  // Check matching active session for this exam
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
    });
  };

  const handleStartStudy = () => {
    onStartExam({
      mode: 'study',
      timeLimitMinutes: 0,
      count: exam.officialConfig.questionCount,
      certification: exam.id,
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
    });
  };

  const examQuestions = useMemo(
    () => questions.filter((q) => (q.certification || '').toUpperCase() === exam.id.toUpperCase()),
    [questions, exam]
  );

  return (
    <div className="flex flex-col min-h-screen bg-bg text-text-primary">
      {/* Top Return Navigation Bar */}
      <nav className="border-b border-border bg-surface px-4 md:px-6 py-3 sticky top-0 z-10 flex items-center justify-between">
        <button
          type="button"
          onClick={onReturnHub}
          data-testid="return-to-hub-btn"
          className="font-sans text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span>←</span>
          <span>Voltar para Simulados</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setIsDebugModalOpen(true)}
            data-testid="start-debug-exam-btn"
            className="px-3 py-1.5 font-mono text-xs font-semibold bg-review-tint border border-review-text text-review-text hover:bg-review-text hover:text-bg rounded-card transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>🐛</span>
            <span>Simulado de Debug (Admin)</span>
          </button>
        )}
      </nav>

      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-16">
        {/* Active Session Alert Banner (if matching active session) */}
        {hasActiveSession && (
          <div
            data-testid="resumption-card"
            className="bg-surface border-2 border-border-strong rounded-card p-5 md:p-6 mb-8 shadow-sm flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-surface-secondary border border-border-strong rounded-badge text-text-primary uppercase tracking-wider">
                  {exam.badge || exam.id}
                </span>
                <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
                  {activeSession?.config.mode === 'study' ? 'MODO PRÁTICA' : 'MODO SIMULADO'}
                </span>
                <span className="font-mono text-[10px] font-semibold text-review-text px-2 py-0.5 bg-review-tint rounded-badge uppercase tracking-wider">
                  SESSÃO PAUSADA
                </span>
              </div>

              <div className="flex items-center gap-4 font-mono text-xs text-text-secondary tabular-nums">
                <span>Tempo: <strong className="text-text-primary font-semibold">{sessionFormattedTime}</strong></span>
                {sessionFlagged > 0 && (
                  <span>Revisão: <strong className="text-review-text font-semibold">{sessionFlagged}</strong></span>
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
            </div>
          </div>
        )}

        {/* Hero Header */}
        <div className="border-b border-border pb-6 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-semibold text-text-tertiary uppercase tracking-wider">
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
          <p className="font-sans text-sm text-text-secondary max-w-[760px] leading-relaxed">
            {exam.description}
          </p>

          {/* Metadata Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="bg-surface border border-border rounded-card p-3 flex flex-col">
              <span className="font-mono text-[11px] text-text-tertiary uppercase">Questões Oficiais</span>
              <span className="font-mono text-lg font-bold text-text-primary tabular-nums">
                {exam.officialConfig.questionCount}
              </span>
            </div>
            <div className="bg-surface border border-border rounded-card p-3 flex flex-col">
              <span className="font-mono text-[11px] text-text-tertiary uppercase">Tempo Estimado</span>
              <span className="font-mono text-lg font-bold text-text-primary tabular-nums">
                {exam.officialConfig.timeLimitMinutes} min
              </span>
            </div>
            <div className="bg-surface border border-border rounded-card p-3 flex flex-col">
              <span className="font-mono text-[11px] text-text-tertiary uppercase">Banco Disponível</span>
              <span className="font-mono text-lg font-bold text-text-primary tabular-nums">
                {availableTotal} questões
              </span>
            </div>
            <div className="bg-surface border border-border rounded-card p-3 flex flex-col">
              <span className="font-mono text-[11px] text-text-tertiary uppercase">Nota de Corte</span>
              <span className="font-mono text-lg font-bold text-text-primary tabular-nums">
                70% (700/1000)
              </span>
            </div>
          </div>
        </div>

        {/* Official Domains & Topics Breakdown */}
        {exam.topics.length > 0 && (
          <section className="mb-8">
            <h2 className="font-mono text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-3">
              Domínios e Tópicos Oficiais
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {exam.topics.map((t) => {
                const topicCount = byTopic[t.id] ?? 0;
                const weightPct = Math.round(t.officialWeight * 100);
                return (
                  <div
                    key={t.id}
                    className="bg-surface border border-border rounded-card p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-sans text-xs font-semibold text-text-primary">
                        {t.label}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary shrink-0 tabular-nums">
                        {weightPct}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-text-secondary font-mono pt-2 border-t border-border">
                      <span>Disponíveis no banco:</span>
                      <strong className="text-text-primary tabular-nums">{topicCount} questões</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Execution Modes Selection */}
        {exam.status === 'active' ? (
          <section className="mb-8">
            <h2 className="font-mono text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-3">
              Modos de Execução
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Modo Oficial */}
              <div className="bg-surface border border-border hover:border-border-strong rounded-card p-5 flex flex-col justify-between transition-colors">
                <div>
                  <div className="font-mono text-xs font-bold text-text-tertiary uppercase mb-1">
                    Cenário Real
                  </div>
                  <h3 className="font-sans text-base font-semibold text-text-primary mb-2">
                    Modo Simulado Oficial
                  </h3>
                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                    Ambiente fiel ao exame real. Tempo cronometrado ({exam.officialConfig.timeLimitMinutes} min), {exam.officialConfig.questionCount} questões oficiais e gabarito apenas ao finalizar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartOfficial}
                  data-testid="start-official-mode-btn"
                  className="w-full py-2.5 px-4 font-sans text-xs font-semibold bg-text-primary text-bg hover:opacity-90 rounded-card transition-opacity flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <span>Iniciar Simulado Oficial</span>
                  <span>→</span>
                </button>
              </div>

              {/* Modo Estudo */}
              <div className="bg-surface border border-border hover:border-border-strong rounded-card p-5 flex flex-col justify-between transition-colors">
                <div>
                  <div className="font-mono text-xs font-bold text-text-tertiary uppercase mb-1">
                    Aprendizado Ativo
                  </div>
                  <h3 className="font-sans text-base font-semibold text-text-primary mb-2">
                    Modo Prática / Estudo
                  </h3>
                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                    Sem cronômetro rígido. Validação imediata com feedback detalhado, explicações conceituais e justificativas pedagógicas por questão.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartStudy}
                  data-testid="start-study-mode-btn"
                  className="w-full py-2.5 px-4 font-sans text-xs font-semibold bg-surface-secondary border border-border-strong text-text-primary hover:bg-text-primary hover:text-bg rounded-card transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Iniciar Modo Estudo</span>
                  <span>→</span>
                </button>
              </div>

              {/* Modo Personalizado */}
              <div className="bg-surface border border-border hover:border-border-strong rounded-card p-5 flex flex-col justify-between transition-colors">
                <div>
                  <div className="font-mono text-xs font-bold text-text-tertiary uppercase mb-1">
                    Foco Customizado
                  </div>
                  <h3 className="font-sans text-base font-semibold text-text-primary mb-2">
                    Modo Personalizado
                  </h3>
                  <p className="font-sans text-xs text-text-secondary leading-relaxed mb-3">
                    Configure tópicos específicos, quantidade de questões e tipo de feedback.
                  </p>

                  {/* Inline configuration controls */}
                  <div className="flex flex-col gap-2 mb-4">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="custom-topic" className="font-mono text-[10px] text-text-tertiary uppercase">
                        Domínio
                      </label>
                      <select
                        id="custom-topic"
                        data-testid="custom-topic-select"
                        value={customTopic}
                        onChange={(e) => setCustomTopic(e.target.value)}
                        className="w-full p-1.5 font-sans text-xs bg-surface-secondary border border-border rounded-card cursor-pointer outline-none"
                      >
                        <option value="all">Todos os Domínios</option>
                        {exam.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label} ({byTopic[t.id] ?? 0}Q)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="custom-count" className="font-mono text-[10px] text-text-tertiary uppercase">
                        Quantidade
                      </label>
                      <select
                        id="custom-count"
                        data-testid="custom-count-select"
                        value={customCount}
                        onChange={(e) => setCustomCount(e.target.value)}
                        className="w-full p-1.5 font-sans text-xs bg-surface-secondary border border-border rounded-card cursor-pointer outline-none"
                      >
                        <option value="15">15 Questões</option>
                        <option value="30">30 Questões</option>
                        <option value={String(defaultCount)}>{defaultCount} Questões (Padrão)</option>
                        <option value="all">Todas as Questões</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="custom-mode" className="font-mono text-[10px] text-text-tertiary uppercase">
                        Feedback
                      </label>
                      <select
                        id="custom-mode"
                        data-testid="custom-mode-select"
                        value={customMode}
                        onChange={(e) => setCustomMode(e.target.value as 'study' | 'official')}
                        className="w-full p-1.5 font-sans text-xs bg-surface-secondary border border-border rounded-card cursor-pointer outline-none"
                      >
                        <option value="study">Modo Prática (Feedback imediato)</option>
                        <option value="official">Modo Simulado (Cronometrado)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartCustom}
                  data-testid="start-custom-mode-btn"
                  className="w-full py-2.5 px-4 font-sans text-xs font-semibold bg-surface-secondary border border-border-strong text-text-primary hover:bg-text-primary hover:text-bg rounded-card transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Iniciar Personalizado</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="p-6 bg-surface-secondary border border-border rounded-card text-center">
            <span className="font-mono text-xs font-semibold text-text-secondary uppercase block mb-1">
              Certificação em Preparação
            </span>
            <p className="font-sans text-sm text-text-secondary max-w-md mx-auto">
              O banco de questões oficiais e simulados estruturados para esta certificação estão em fase de elaboração técnica.
            </p>
          </div>
        )}
      </main>

      {/* Admin Debug Setup Modal */}
      {isAdmin && (
        <DebugExamSetup
          isOpen={isDebugModalOpen}
          onClose={() => setIsDebugModalOpen(false)}
          allQuestions={examQuestions}
          onStartExam={(selectedQuestions, config) => {
            setIsDebugModalOpen(false);
            if (onStartDebugExam) {
              onStartDebugExam(selectedQuestions, config);
            } else {
              onStartExam(config);
            }
          }}
        />
      )}
    </div>
  );
};
```

---

## 5. Verification Method

To independently verify the specifications, contracts, and test requirements:

1. **Verify Baseline Test Suite Passing**:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   *Expected result*: 30 test files pass, 231 tests pass with 0 failures.

2. **Verify Monorepo Build Integrity**:
   ```bash
   npm run build
   ```
   *Expected result*: All 3 packages compile with exit code 0 (`@zenith-cert/shared`, `@zenith-cert/web`, `@zenith-cert/functions`).

3. **Verify Contract & Trigger Alignment**:
   Inspect the mock test interactions against the specified test IDs:
   - `getByTestId('return-to-hub-btn')` invokes `onReturnHub`
   - `getByTestId('start-official-mode-btn')` invokes `onStartExam({ mode: 'official', timeLimitMinutes: 90, count: 45, certification: 'DP-700' })`
   - `getByTestId('start-study-mode-btn')` invokes `onStartExam({ mode: 'study', timeLimitMinutes: 0, count: 45, certification: 'DP-700' })`
   - `getByTestId('start-custom-mode-btn')` invokes `onStartExam` with configured options
   - `getByTestId('resume-exam-btn')` invokes `onResumeExam`
   - `getByTestId('discard-session-btn')` invokes `onDiscardSession`
   - `getByTestId('start-debug-exam-btn')` renders when `isAdmin: true` and is absent when `isAdmin: false`.

4. **Invalidation Conditions**:
   - Any failure of `npm run build` or `npm run test`.
   - Modifying `@zenith-cert/shared` schemas unnecessarily.
   - Importing `ActiveExamSession` from `@zenith-cert/shared` (must be imported from `../lib/sessionStorage`).
   - Using `lucide-react` imports (must use inline SVGs).
