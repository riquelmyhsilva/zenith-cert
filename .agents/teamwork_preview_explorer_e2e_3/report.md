# Zenith Cert E2E Track — Specification Mining & Contract Report

**Explorer**: Explorer 3 (Spec Miner)  
**Date**: 2026-09-11  
**Status**: Baseline Verified / Specifications Mined  
**Monorepo Working Directory**: `/home/rx/Documents/zenith-cert`  
**Working Directory**: `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_3`

---

## 1. Executive Summary & Monorepo Baseline

A comprehensive baseline check of the Zenith Cert monorepo was executed:
1. **Automated Test Suite Baseline (`@zenith-cert/web`)**:
   - Command: `npm run test --workspace=@zenith-cert/web`
   - Result: **30 test files passed, 231 tests passed, 0 failures, 0 regressions**.
   - Execution duration: ~47.8s.
2. **Monorepo Build Baseline**:
   - Command: `npm run build`
   - Result: **100% success across all 3 workspaces** (`@zenith-cert/shared` via `tsc`, `@zenith-cert/web` via `tsc -b && vite build`, `@zenith-cert/functions` via `esbuild`).
   - Exit code: 0.
3. **Core Refactoring Objective**:
   - Transform the main Hub screen (`/simulados`) into a clean visual grid of certification cards without immediate action buttons.
   - Introduce clickable cards navigating to dedicated certification screens (`/simulados/:examId`), supporting browser history (`pushState`/`popstate`) and direct deep linking.
   - Introduce `ExamDetailScreen` featuring structured metadata, official domains/weights with dynamic counts, 3 execution modes (Official, Study, Custom), active session resumption/discard alerts, and return navigation.
   - Maintain 100% passing tests for existing 231 tests while adding ≥30 new tests across Tiers 1-4, reaching ≥261 total tests.

---

## 2. Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| F1 | UI / Card | Clean Visual Exam Card | Hub exam card displaying badge, provider, title, description, and status without direct action buttons | `exam: ExamDefinition`, `questions?: Question[]`, `onSelectExam: (e) => void` | Rendered card with testId `exam-card-${id}`, clickable | Inactive/disabled when `status === 'coming_soon'` | `ORIGINAL_REQUEST.md` § R1, `PROJECT.md` § Feature 1 |
| F2 | UI / Hub | Active vs Coming Soon Grouping | Separation of exams into available certifications (DP-900, DP-700, DP-600) and in-preparation (AZ-900, AI-900) | `EXAMS_REGISTRY`, `questions` | Two visual sections with headers "EXAMES DISPONÍVEIS" and "EM PREPARAÇÃO" | If no coming-soon exams exist, omit section | `ORIGINAL_REQUEST.md` § R1, `PROJECT.md` § Feature 2 |
| F3 | UI / Dedicated | Dedicated Exam Screen UI & Metadata | Dedicated screen showing certification header: badge, provider, title, full description, official question count, estimated time | `exam: ExamDefinition`, `questions?: Question[]` | Rendered `ExamDetailScreen` with testId `exam-detail-screen` or `exam-detail-${id}` | If invalid exam provided, fallback to Hub or not found message | `ORIGINAL_REQUEST.md` § R3, `PROJECT.md` § Feature 3 |
| F4 | UI / Domains | Official Domains & Topics Breakdown | Breakdown of official domains with weights (%) and dynamic question counts from current bank | `exam.topics`, `questions: Question[]` | Domain list items showing percentage weight and computed question pill | Topics with 0 questions show count 0 without error | `ORIGINAL_REQUEST.md` § R3, `packages/shared/src/exam-registry.ts` |
| F5 | Exam Launch | Modo Simulado Oficial | Launcher for official timed exam simulation (official count, timed, sanitized questions without answers) | Mode button click | Invokes `onStartExam({ mode: 'official', timeLimitMinutes, certification, count })` | Prevent launch if question pool is 0; trigger overwrite alert if active session exists | `ORIGINAL_REQUEST.md` § R3, `PROJECT.md` § Feature 5 |
| F6 | Exam Launch | Modo Prática / Estudo | Launcher for untimed study mode with immediate feedback and question explanations | Mode button click | Invokes `onStartExam({ mode: 'study', timeLimitMinutes: 0, certification, count })` | Trigger overwrite alert if active session exists | `ORIGINAL_REQUEST.md` § R3, `PROJECT.md` § Feature 6 |
| F7 | Exam Launch | Modo Personalizado | Custom simulation setup allowing user to select topic filter and question count | User inputs: topic dropdown, count selector | Invokes `onStartExam({ mode, timeLimitMinutes, certification, topic, count })` | Fallback to 'all' topics if invalid selection | `ORIGINAL_REQUEST.md` § R3, `PROJECT.md` § Feature 7 |
| F8 | Navigation | Return to Hub Button | Navigation button on `ExamDetailScreen` to return to main Hub grid | Button click (`return-hub-btn`) | Invokes `onReturnHub()`, updates URL to `/simulados` | Safe no-op if callback omitted | `ORIGINAL_REQUEST.md` § R2, `PROJECT.md` § Feature 8 |
| F9 | Routing | SPA Route `/simulados/:examId` | Route matching and URL updating for dedicated exam screens; case-insensitive slug parsing | URL path (e.g. `/simulados/dp-700`, `/simulados/DP-700`) | Mounts `ExamDetailScreen` for matched exam | If slug does not match any registered exam, fallback to Hub | `ORIGINAL_REQUEST.md` § R2, `PROJECT.md` § Feature 9 |
| F10 | Routing / History | Browser History Sync (Back/Forward) | Synchronization with browser `popstate` events (`pushState`/`popstate`) for back and forward buttons | Window history popstate event | Updates view state between `hub` and `exam-detail` without page reload | Avoid infinite pushState loops or invalid state pushes | `ORIGINAL_REQUEST.md` § R2, `PROJECT.md` § Feature 10 |
| F11 | Session | Active Session Resumption & Discard | Detection of active session on dedicated screen with progress alert and Resume / Discard actions | `activeSession: ActiveExamSession` | Displays resumption card with answered %, elapsed time; buttons for `onResumeExam` and `onDiscardSession` | Discarding clears session cleanly from localStorage/Firestore | `ORIGINAL_REQUEST.md` § R4, `PROJECT.md` § Feature 11 |
| F12 | Transition | Transition to ExamScreen | Seamless transition to exam runner (`ExamScreen`) with corresponding `ExamConfig` and initialized session | Triggered by any mode start or session resume | Mounts `ExamScreen` with `questions`, `fullQuestions`, and `config` | Alert user if questions cannot be generated | `ORIGINAL_REQUEST.md` § R4, `App.tsx` |
| F13 | Quality / Infra | Monorepo Test & Build Integrity | Automated verification of 100% passing tests and build | `npm run test --workspace=@zenith-cert/web`, `npm run build` | Zero test failures, 0 TypeScript errors, 100% build pass | Any failure blocks deployment / PR | `ORIGINAL_REQUEST.md` § R5, `TEST_INFRA.md` |

---

## 3. Edge Cases & Failure Modes

| # | Feature | Input / Scenario | Observed / Required Behavior |
|---|---------|------------------|------------------------------|
| E1 | Routing (F9) | Path with trailing slash: `/simulados/dp-700/` | Normalizes slug to `dp-700` and correctly resolves DP-700 exam definition. |
| E2 | Routing (F9) | Mixed-case or uppercase slug: `/simulados/Dp-700` or `/SIMULADOS/DP-700` | Normalized case-insensitively; correctly resolves DP-700 exam definition. |
| E3 | Routing (F9) | Unrecognized exam slug: `/simulados/invalid-cert-123` | Fails safe: resolves to Hub view (`view = 'hub'`) or renders user-friendly 404 with Return to Hub button. |
| E4 | Routing (F9) | Route without slug: `/simulados` or `/simulados/` | Renders `HubScreen` without crashing. |
| E5 | Routing (F9) | Non-exam paths: `/telemetria`, `/revisao` | Renders `AnalyticsScreen` and `ReviewScreen` respectively; does not trigger exam detail. |
| E6 | ExamCard (F1) | Inactive Exam Card (`status: 'coming_soon'`) clicked | Click event is suppressed / disabled; does NOT trigger navigation; "EM PREPARAÇÃO" badge remains visible. |
| E7 | ExamDetailScreen (F4) | Exam topics with 0 questions in database pool | Renders domain item with count `0` without dividing by zero or crashing. |
| E8 | Active Session (F11) | Active session exists for *different* certification (e.g. paused DP-900 session, but user opens DP-700 screen) | Resumption card on DP-700 only shows if active session is for DP-700. If user starts DP-700, `OverwriteSessionModal` warns before discarding DP-900. |
| E9 | Active Session (F11) | Corrupted session in `localStorage` | `getActiveExamSession()` handles corrupted JSON safely and returns `null`; UI displays normal setup. |
| E10 | History Popstate (F10) | User clicks Hub -> Exam -> Browser Back | `popstate` event fires; view state transitions back to Hub without page refresh. |
| E11 | History Popstate (F10) | User clicks Browser Forward after Back | Transitions forward to `ExamDetailScreen` with the previously selected exam. |
| E12 | Custom Mode (F7) | User selects "all" topics vs specific topic | "all" sets `topic: null`; specific topic sets `topic: 'ingest-and-transform'`. |
| E13 | Admin Debug (F1) | Admin user (`isAdmin = true`) viewing Hub vs Dedicated Screen | `HubScreen` must maintain `data-testid="start-debug-exam-btn"` to satisfy existing `admin-debug-exam.test.tsx` suite; `ExamDetailScreen` can also offer admin debug. |

---

## 4. Component Contracts & Interface Specifications

### 4.1. `ExamCard` Contract (`apps/web/src/components/ui/ExamCard.tsx`)
- **Props**:
  ```ts
  export interface ExamCardProps {
    exam: ExamDefinition;
    questions?: Question[];
    onSelectExam?: (exam: ExamDefinition) => void;
  }
  ```
- **Key Rules**:
  - **No Action Buttons**: All direct execution buttons (`start-official-exam-btn-...`, `start-study-exam-btn-...`, `customize-exam-btn-...`, `start-full-exam-btn-...`) are **removed**.
  - **Clickable Surface**: Entire card for active exams (`exam.status === 'active'`) is clickable, calling `onSelectExam?.(exam)`.
  - **Coming Soon**: When `exam.status === 'coming_soon'`, card displays `EM PREPARAÇÃO` badge and is not clickable.
  - **Attributes**: `data-testid={`exam-card-${exam.id.toLowerCase()}`}`, badge, provider, title, description, and status chip.

### 4.2. `HubScreen` Contract (`apps/web/src/screens/HubScreen.tsx`)
- **Props**:
  ```ts
  export interface HubScreenProps {
    onStartExam?: (config: ExamConfig) => void;
    onSelectExam?: (exam: ExamDefinition) => void;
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
- **Key Rules**:
  - Passing `onSelectExam` delegates card click to parent (`App.tsx`).
  - To prevent regressions in existing tests (`admin-debug-exam.test.tsx`, `session-persistence-resume.test.tsx`), `HubScreen` must:
    - Retain `data-testid="resumption-card"` when `activeSession` is present.
    - Retain `data-testid="start-debug-exam-btn"` when `isAdmin={true}` (e.g. in an Admin toolbar or banner within `HubScreen`).
    - Keep `onStartExam` optional so old test calls do not error.

### 4.3. `ExamDetailScreen` Contract (`apps/web/src/screens/ExamDetailScreen.tsx`)
- **Props**:
  ```ts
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
- **Key Rules**:
  - **Structured Header**: Badge (`exam.badge`), Provider (`exam.provider`), Title (`exam.title`), Description (`exam.description`), Question Count (`exam.officialConfig.questionCount`), Estimated Time (`exam.officialConfig.timeLimitMinutes`).
  - **Official Topics Breakdown**: List official topics from `exam.topics` with `officialWeight` formatted as a percentage and dynamic question count computed via `computeExamTopicCounts(questions, exam)`.
  - **Mode Selection**:
    1. **Modo Simulado Oficial**: Button with `data-testid="start-official-mode-btn"`, launches `{ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, certification: exam.id, count: exam.officialConfig.questionCount }`.
    2. **Modo Prática / Estudo**: Button with `data-testid="start-study-mode-btn"`, launches `{ mode: 'study', timeLimitMinutes: 0, certification: exam.id, count: exam.officialConfig.questionCount }`.
    3. **Modo Personalizado**: Dropdown/selector for domains (`data-testid="custom-topic-select"`), count selector (`data-testid="custom-count-select"`), and button `data-testid="start-custom-mode-btn"`.
  - **Return Navigation**: Button with `data-testid="return-hub-btn"`, calling `onReturnHub()`.
  - **Active Session Alert**: When `activeSession` matches `exam.id`, display alert/banner with `data-testid="exam-detail-resumption-card"`, Resume button `data-testid="resume-exam-btn"`, and Discard button `data-testid="discard-session-btn"`.

### 4.4. `App.tsx` Routing & State Machine
- **State Definition**:
  ```ts
  type ViewMode = 'hub' | 'exam-detail' | 'analytics' | 'review' | 'exam' | 'results';
  const [view, setView] = useState<ViewMode>(resolveInitialView);
  const [selectedExam, setSelectedExam] = useState<ExamDefinition | null>(resolveInitialExam);
  ```
- **Navigation Handlers**:
  - Selecting Exam: `setSelectedExam(exam)`, `setView('exam-detail')`, `window.history.pushState(null, '', `/simulados/${exam.id.toLowerCase()}`)`.
  - Returning to Hub: `setSelectedExam(null)`, `setView('hub')`, `window.history.pushState(null, '', '/simulados')`.
  - `popstate` listener: Reads `window.location.pathname`, dynamically resolves view (`hub`, `exam-detail`, `analytics`, `review`).

---

## 5. Mapping of Features F1 to F13 to Concrete Assertion Patterns

### F1: Clean Visual Exam Card
- **Test File**: `apps/web/src/test/exam-card.test.tsx` (Tier 2)
- **Assertion Patterns**:
  ```tsx
  // 1. Renders active card metadata
  render(<ExamCard exam={dp700} questions={mockQuestions} onSelectExam={onSelectExam} />);
  expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
  expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  expect(screen.getByText('MICROSOFT FABRIC')).toBeInTheDocument();
  expect(screen.getByText('DP-700')).toBeInTheDocument();

  // 2. Asserts absence of old action buttons
  expect(screen.queryByTestId('start-official-exam-btn-dp-700')).toBeNull();
  expect(screen.queryByTestId('start-study-exam-btn-dp-700')).toBeNull();
  expect(screen.queryByTestId('customize-exam-btn-dp-700')).toBeNull();
  expect(screen.queryByTestId('start-full-exam-btn-dp-700')).toBeNull();

  // 3. Asserts card click triggers onSelectExam
  fireEvent.click(screen.getByTestId('exam-card-dp-700'));
  expect(onSelectExam).toHaveBeenCalledWith(dp700);

  // 4. Coming soon card displays badge and does not trigger onSelectExam
  render(<ExamCard exam={az900} onSelectExam={onSelectExam} />);
  expect(screen.getByText('EM PREPARAÇÃO')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('exam-card-az-900'));
  expect(onSelectExam).not.toHaveBeenCalled();
  ```

### F2: Active vs Coming Soon Grouping
- **Test File**: `apps/web/src/test/exam-card.test.tsx` and `apps/web/src/test/exam-flow-navigation.test.tsx` (Tiers 2 & 4)
- **Assertion Patterns**:
  ```tsx
  render(<HubScreen onSelectExam={vi.fn()} />);
  expect(screen.getByText('EXAMES DISPONÍVEIS')).toBeInTheDocument();
  expect(screen.getByText('EM PREPARAÇÃO')).toBeInTheDocument();
  expect(screen.getByTestId('exam-card-dp-900')).toBeInTheDocument();
  expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
  expect(screen.getByTestId('exam-card-dp-600')).toBeInTheDocument();
  expect(screen.getByTestId('exam-card-az-900')).toBeInTheDocument();
  expect(screen.getByTestId('exam-card-ai-900')).toBeInTheDocument();
  ```

### F3: Dedicated Exam Screen UI & Metadata
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` (Tier 2)
- **Assertion Patterns**:
  ```tsx
  render(<ExamDetailScreen exam={dp700} questions={mockQuestions} onStartExam={vi.fn()} onReturnHub={vi.fn()} />);
  expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  expect(screen.getByText('MICROSOFT FABRIC')).toBeInTheDocument();
  expect(screen.getByText('DP-700')).toBeInTheDocument();
  expect(screen.getByText(/Planejamento, ingestão, transformação/)).toBeInTheDocument();
  expect(screen.getByText(/45/)).toBeInTheDocument(); // Official question count
  expect(screen.getByText(/90/)).toBeInTheDocument(); // Time limit
  ```

### F4: Official Domains & Topics Breakdown
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` (Tier 2)
- **Assertion Patterns**:
  ```tsx
  render(<ExamDetailScreen exam={dp700} questions={mockDp700Questions} onStartExam={vi.fn()} onReturnHub={vi.fn()} />);
  expect(screen.getByText('Ingest and transform data')).toBeInTheDocument();
  expect(screen.getByText(/40%/)).toBeInTheDocument(); // Official weight
  expect(screen.getByText('Monitor and optimize data analytics solutions')).toBeInTheDocument();
  expect(screen.getByText(/30%/)).toBeInTheDocument();
  ```

### F5: Modo Simulado Oficial
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` and `dedicated-exam-integration.test.tsx` (Tiers 2 & 3)
- **Assertion Patterns**:
  ```tsx
  const onStartExam = vi.fn();
  render(<ExamDetailScreen exam={dp700} onStartExam={onStartExam} onReturnHub={vi.fn()} />);
  const officialBtn = screen.getByTestId('start-official-mode-btn');
  fireEvent.click(officialBtn);
  expect(onStartExam).toHaveBeenCalledWith({
    mode: 'official',
    timeLimitMinutes: 90,
    certification: 'DP-700',
    count: 45,
  });
  ```

### F6: Modo Prática / Estudo
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` and `dedicated-exam-integration.test.tsx` (Tiers 2 & 3)
- **Assertion Patterns**:
  ```tsx
  const onStartExam = vi.fn();
  render(<ExamDetailScreen exam={dp700} onStartExam={onStartExam} onReturnHub={vi.fn()} />);
  const studyBtn = screen.getByTestId('start-study-mode-btn');
  fireEvent.click(studyBtn);
  expect(onStartExam).toHaveBeenCalledWith({
    mode: 'study',
    timeLimitMinutes: 0,
    certification: 'DP-700',
    count: 45,
  });
  ```

### F7: Modo Personalizado
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` and `dedicated-exam-integration.test.tsx` (Tiers 2 & 3)
- **Assertion Patterns**:
  ```tsx
  const onStartExam = vi.fn();
  render(<ExamDetailScreen exam={dp700} questions={mockQuestions} onStartExam={onStartExam} onReturnHub={vi.fn()} />);
  fireEvent.change(screen.getByTestId('custom-topic-select'), { target: { value: 'ingest-and-transform' } });
  fireEvent.change(screen.getByTestId('custom-count-select'), { target: { value: '20' } });
  fireEvent.click(screen.getByTestId('start-custom-mode-btn'));
  expect(onStartExam).toHaveBeenCalledWith(expect.objectContaining({
    certification: 'DP-700',
    topic: 'ingest-and-transform',
    count: 20,
  }));
  ```

### F8: Return to Hub Button
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` (Tier 2) and `exam-flow-navigation.test.tsx` (Tier 4)
- **Assertion Patterns**:
  ```tsx
  const onReturnHub = vi.fn();
  render(<ExamDetailScreen exam={dp700} onStartExam={vi.fn()} onReturnHub={onReturnHub} />);
  const returnBtn = screen.getByTestId('return-hub-btn');
  fireEvent.click(returnBtn);
  expect(onReturnHub).toHaveBeenCalledTimes(1);
  ```

### F9: SPA Route `/simulados/:examId`
- **Test File**: `apps/web/src/test/exam-navigation.test.ts` (Tier 1) and `exam-flow-navigation.test.tsx` (Tier 4)
- **Assertion Patterns**:
  ```ts
  // Tier 1 Helper tests:
  expect(parseExamSlug('/simulados/dp-700')).toBe('DP-700');
  expect(parseExamSlug('/simulados/DP-700/')).toBe('DP-700');
  expect(parseExamSlug('/simulados/dp-600?tab=overview')).toBe('DP-600');
  expect(parseExamSlug('/simulados')).toBeNull();
  expect(parseExamSlug('/telemetria')).toBeNull();
  expect(parseExamSlug('/simulados/invalid-xyz')).toBeNull(); // or returns sanitized slug for lookup
  ```

### F10: Browser History Sync (Back/Forward)
- **Test File**: `apps/web/src/test/exam-flow-navigation.test.tsx` (Tier 4)
- **Assertion Patterns**:
  ```tsx
  // User on Hub -> clicks DP-700 -> screen updates to ExamDetailScreen
  fireEvent.click(screen.getByTestId('exam-card-dp-700'));
  expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/simulados/dp-700');

  // Trigger popstate (Back)
  window.history.back();
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(screen.getByText('Simulados de Certificação Cloud')).toBeInTheDocument();
  ```

### F11: Active Session Resumption & Discard
- **Test File**: `apps/web/src/test/dedicated-exam-integration.test.tsx` (Tier 3)
- **Assertion Patterns**:
  ```tsx
  const onResume = vi.fn();
  const onDiscard = vi.fn();
  render(
    <ExamDetailScreen
      exam={dp700}
      activeSession={mockDp700Session}
      onResumeExam={onResume}
      onDiscardSession={onDiscard}
      onStartExam={vi.fn()}
      onReturnHub={vi.fn()}
    />
  );
  expect(screen.getByTestId('exam-detail-resumption-card')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('resume-exam-btn'));
  expect(onResume).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByTestId('discard-session-btn'));
  expect(onDiscard).toHaveBeenCalledTimes(1);
  ```

### F12: Transition to ExamScreen
- **Test File**: `apps/web/src/test/exam-flow-navigation.test.tsx` (Tier 4)
- **Assertion Patterns**:
  ```tsx
  // Start official exam from ExamDetailScreen
  fireEvent.click(screen.getByTestId('start-official-mode-btn'));
  // Asserts ExamScreen is rendered
  expect(screen.getByTestId('exam-progress-header')).toBeInTheDocument();
  expect(screen.getByTestId('single-choice-question')).toBeInTheDocument();
  ```

### F13: Monorepo Test & Build Integrity
- **Test Targets**:
  - `npm run test --workspace=@zenith-cert/web` (Total tests ≥261, 0 failures)
  - `npm run build` (All workspaces build successfully)

---

## 6. Regression & Breakage Risk Analysis

The specification probe uncovered two major areas of potential test breakage that must be handled carefully during implementation:

### 1. `apps/web/src/test/exam-card.test.tsx` (Direct Breakage)
- **Cause**: The current `exam-card.test.tsx` asserts the existence of:
  - `start-official-exam-btn-dp-700`
  - `start-study-exam-btn-dp-700`
  - `customize-exam-btn-dp-700`
  - `start-full-exam-btn-dp-700`
- **Mitigation**: This file is explicitly scheduled to be refactored in M1/Tier 2 to verify the *clean* card presentation and `onSelectExam` callback instead of action buttons.

### 2. `apps/web/src/test/admin-debug-exam.test.tsx` (Side-Effect Breakage Risk)
- **Cause**: `admin-debug-exam.test.tsx` tests lines 105-148:
  ```tsx
  render(<HubScreen onStartExam={vi.fn()} isAdmin={true} allQuestions={mockQuestions} />);
  const debugBtn = screen.getByTestId('start-debug-exam-btn');
  expect(debugBtn).toBeInTheDocument();
  ```
  Currently, `start-debug-exam-btn` was rendered inside `ExamCard` when `isAdmin = true`.
- **Mitigation Requirement**: When `ExamCard` is stripped of action buttons, `HubScreen` **must retain** the admin debug trigger with `data-testid="start-debug-exam-btn"` (for example, in an Admin utility banner or header area in `HubScreen`) so that `admin-debug-exam.test.tsx` continues to pass 100%!

### 3. `apps/web/src/test/session-persistence-resume.test.tsx` (Resumption Card Coexistence)
- **Cause**: `session-persistence-resume.test.tsx` asserts `data-testid="resumption-card"` on `HubScreen`.
- **Mitigation Requirement**: `HubScreen` must keep its existing resumption card for paused sessions, and `ExamDetailScreen` adds its own `exam-detail-resumption-card` (or shares the component) when focused on that specific certification.

---

## 7. Criteria for `TEST_READY.md`

Upon completion of test authoring, `TEST_READY.md` must be published at the project root with the following verified criteria:

1. **Test Quantity & Coverage Thresholds**:
   - **Tier 1 (Unit/Helpers)**: `apps/web/src/test/exam-navigation.test.ts` (≥5 tests)
   - **Tier 2 (Components)**:
     - `apps/web/src/test/exam-card.test.tsx` (≥5 tests)
     - `apps/web/src/test/exam-detail-screen.test.tsx` (≥5 tests)
   - **Tier 3 (Integration)**: `apps/web/src/test/dedicated-exam-integration.test.tsx` (≥10 tests)
   - **Tier 4 (E2E Scenarios)**: `apps/web/src/test/exam-flow-navigation.test.tsx` (≥5 scenarios)
   - **Total New Test Count**: **≥30 new test cases**.
   - **Total Monorepo Web Tests**: **≥261 passing tests** (231 baseline + ≥30 new).
2. **Execution Commands**:
   - `npm run test --workspace=@zenith-cert/web` must exit with code 0.
   - `npm run build` must exit with code 0.
3. **Checklist Validation**:
   - [x] All 13 features (F1 to F13) covered by opaque-box assertion patterns.
   - [x] Zero regressions in existing 231 tests across 30 test files.
   - [x] Full TypeScript type-safety across `@zenith-cert/shared`, `@zenith-cert/web`, and `@zenith-cert/functions`.
