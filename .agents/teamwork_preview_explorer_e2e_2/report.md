# Comprehensive Investigation Report: Tier 3 & Tier 4 E2E Test Specifications
**Author**: Explorer 2 (E2E Testing Track)  
**Date**: 2026-09-11T23:52:00Z  
**Target Files**:
1. `apps/web/src/test/dedicated-exam-integration.test.tsx` (Tier 3: Dedicated Exam & Session Integration)
2. `apps/web/src/test/exam-flow-navigation.test.tsx` (Tier 4: End-to-End Real-World Scenarios)

---

## 1. Executive Summary

This investigation outlines the complete architecture, test requirements, technical contracts, and exact test case specifications for **Tier 3 (Integration)** and **Tier 4 (E2E Real-World Scenarios)** of the Zenith Cert Exam Selection & Presentation Flow refactoring.

The current codebase features 231 passing tests across 30 test files. The refactoring introduces a dedicated certification configuration screen (`ExamDetailScreen`), clean exam cards on `HubScreen`, SPA routing (`/simulados/:examId`) in `App.tsx`, and bidirectional browser history synchronization (`popstate` / `pushState`).

Tier 3 validates the isolated and combined behavior of the dedicated exam configuration screen with active session detection, resumption alert display, resume/discard actions, and execution mode launches (Official, Study, and Custom). Tier 4 validates full end-to-end user navigation flows mounted on `<App />` under `jsdom`, testing direct URL landing, browser history navigation, mode transitions into `ExamScreen`, and session overwrite safeguards.

---

## 2. Architecture & Interface Contracts

### 2.1 Interface Contracts
From `PROJECT.md` and codebase inspection:

#### `ExamCard` ↔ `HubScreen`
- **Props**:
  - `exam: ExamDefinition`
  - `questions?: Question[]`
  - `onSelectExam: (exam: ExamDefinition) => void`
- **Behavior**:
  - No direct action buttons inside cards.
  - Clicking an active card triggers `onSelectExam(exam)`.

#### `ExamDetailScreen` ↔ `App.tsx`
- **Props**:
  - `exam: ExamDefinition`
  - `questions?: Question[]`
  - `activeSession?: ActiveExamSession | null`
  - `onResumeExam?: () => void`
  - `onDiscardSession?: () => void`
  - `onStartExam: (config: ExamConfig) => void`
  - `onReturnHub: () => void`
  - `isAdmin?: boolean`
  - `onStartDebugExam?: (questions: Question[], config: ExamConfig) => void`
- **Behavior**:
  - Displays certification header (badge, provider, title, description).
  - Displays official stats (question count, time limit).
  - Displays official domains/topics breakdown with dynamic question counts and weights.
  - Renders active session alert if `activeSession` is present and matches the exam.
  - Provides execution modes:
    - **Modo Simulado Oficial**: launches with official question count and official time limit.
    - **Modo Prática / Estudo**: launches untimed with immediate feedback.
    - **Modo Personalizado**: allows selecting question count, topic filter, and resolution mode.
  - Provides return button to Hub (`onReturnHub`).

### 2.2 Routing & History Contract
- **URLs**:
  - `/` or `/simulados` ➔ `HubScreen`
  - `/simulados/:examId` (e.g. `/simulados/dp-700`, case-insensitive) ➔ `ExamDetailScreen`
  - `/telemetria` ➔ `AnalyticsScreen`
  - `/revisao` ➔ `ReviewScreen`
- **History Sync**:
  - Navigating from Hub to an exam card calls `window.history.pushState({}, '', '/simulados/' + exam.id.toLowerCase())`.
  - Clicking return button calls `window.history.pushState({}, '', '/simulados')` (or `/`).
  - Browser Back (`window.history.back()`) and Forward emit `popstate`, triggering path synchronization in `App.tsx`.
  - Direct URL landing on `/simulados/dp-700` loads the dedicated screen immediately without showing Hub first.
  - Invalid exam slugs gracefully redirect or fall back to `/simulados` (HubScreen) without crashing.

---

## 3. Tier 3 Test Specification: `apps/web/src/test/dedicated-exam-integration.test.tsx`

### 3.1 Objective & Scope
Test the integration between `ExamDetailScreen`, session state, and exam configuration. This tier exercises features F5, F6, F7, and F11 in a focused integration context, verifying that user actions correctly produce the intended `ExamConfig` and trigger session lifecycle callbacks.

### 3.2 Target Test Cases (≥10 required; 12 specified)

#### Suite 1: Active Session Detection and Alert Rendering (F11)
- **Test 3.1: Active session alert rendering with progress metrics**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `activeSession`:
    - 1 of 2 questions answered (50%).
    - `timeSpent = 150` (formatted `02:30`).
    - 1 flagged question.
  - **Assertions**:
    - Alert banner (`data-testid="resumption-card"` or `data-testid="active-session-alert"`) is visible.
    - Text contains "SESSÃO PAUSADA".
    - Displays "1 de 2 questões respondidas (50%)".
    - Displays elapsed time "02:30" and flagged count "1".
    - Renders `resume-exam-btn` and `discard-session-btn`.

- **Test 3.2: No alert rendered when active session is null**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `activeSession={null}`.
  - **Assertions**:
    - `queryByTestId('resumption-card')` is `null`.
    - No "SESSÃO PAUSADA" text.
    - All 3 execution mode launch buttons are immediately visible and clickable.

- **Test 3.3: Active session isolation by certification**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `activeSession` configured for `DP-900`.
  - **Assertions**:
    - Dedicated screen for `DP-700` does not display the active session alert for a different certification (`queryByTestId('resumption-card')` is `null`).

#### Suite 2: Session Actions (Resume & Discard) (F11)
- **Test 3.4: Resume exam action triggers `onResumeExam`**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `activeSession` and `onResumeExam = vi.fn()`.
  - **Action**: Click `resume-exam-btn`.
  - **Assertions**:
    - `onResumeExam` is called exactly 1 time.
    - `onStartExam` is not called.

- **Test 3.5: Discard session action triggers `onDiscardSession`**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `activeSession` and `onDiscardSession = vi.fn()`.
  - **Action**: Click `discard-session-btn`.
  - **Assertions**:
    - `onDiscardSession` is called exactly 1 time.
    - `onResumeExam` is not called.

#### Suite 3: Modo Simulado Oficial (F5)
- **Test 3.6: Launching Official Simulation for DP-700**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `onStartExam = vi.fn()`.
  - **Action**: Click "Iniciar Modo Simulado Real" (`start-official-mode-btn` or `start-official-exam-btn-dp-700`).
  - **Assertions**:
    - `onStartExam` called with:
      ```typescript
      {
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        count: 45,
      }
      ```

- **Test 3.7: Launching Official Simulation for DP-900**
  - **Setup**: Render `ExamDetailScreen` for `DP-900` with `onStartExam = vi.fn()`.
  - **Action**: Click official mode start button.
  - **Assertions**:
    - `onStartExam` called with:
      ```typescript
      {
        mode: 'official',
        timeLimitMinutes: 60,
        certification: 'DP-900',
        count: 40,
      }
      ```

#### Suite 4: Modo Prática / Estudo (F6)
- **Test 3.8: Launching Study Mode with immediate feedback**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `onStartExam = vi.fn()`.
  - **Action**: Click "Modo Prática (Feedback)" (`start-study-mode-btn`).
  - **Assertions**:
    - `onStartExam` called with:
      ```typescript
      {
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        count: 45,
      }
      ```

#### Suite 5: Modo Personalizado (F7)
- **Test 3.9: Launching Custom Mode with topic filter and custom question count**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `onStartExam = vi.fn()`.
  - **Action**:
    1. Open custom mode configuration.
    2. Select topic `ingest-and-transform`.
    3. Select question count `15`.
    4. Select mode `study`.
    5. Submit form.
  - **Assertions**:
    - `onStartExam` called with:
      ```typescript
      {
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: 'ingest-and-transform',
        count: 15,
      }
      ```

- **Test 3.10: Launching Custom Mode with all topics and timed official setting**
  - **Setup**: Render `ExamDetailScreen` for `DP-700` with `onStartExam = vi.fn()`.
  - **Action**:
    1. Select topic `all`.
    2. Select question count `30`.
    3. Select mode `official`.
    4. Submit form.
  - **Assertions**:
    - `onStartExam` called with:
      ```typescript
      {
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        topic: null,
        count: 30,
      }
      ```

- **Test 3.11: Launching Custom Mode with all questions of a domain**
  - **Setup**: Render `ExamDetailScreen` with sample questions.
  - **Action**: Select topic `security-and-governance` and count `all`.
  - **Assertions**:
    - `onStartExam` called with `topic: 'security-and-governance'` and `count` representing total available or `9999`.

#### Suite 6: Return to Hub Callback (F8)
- **Test 3.12: Return to Hub button triggers `onReturnHub`**
  - **Setup**: Render `ExamDetailScreen` with `onReturnHub = vi.fn()`.
  - **Action**: Click "Voltar aos Simulados" (`return-to-hub-btn`).
  - **Assertions**:
    - `onReturnHub` is called exactly 1 time.

---

## 4. Tier 4 Test Specification: `apps/web/src/test/exam-flow-navigation.test.tsx`

### 4.1 Objective & Scope
Verify end-to-end user navigation flows by rendering the full application (`<App />`) under Vitest/jsdom. Exercises features F1, F3, F4, F5, F6, F7, F8, F9, F10, F11, and F12 across complete user journeys.

### 4.2 Target Scenarios (≥5 required; 6 specified)

#### Scenario 1: Direct URL Landing on `/simulados/dp-700` and Study Mode Launch (F3, F4, F6, F9, F12)
1. **Precondition**:
   - `window.history.pushState({}, '', '/simulados/dp-700')`.
   - `localStorage` and `sessionStorage` empty.
2. **Mount**: Render `<App />` wrapped in `<QueryClientProvider>`.
3. **Step 1 (Direct Load)**:
   - App reads `window.location.pathname`.
   - Dedicated screen for DP-700 is mounted directly.
   - Hub screen ("EXAMES DISPONÍVEIS") is NOT rendered.
   - Verifies header badge "DP-700", provider "MICROSOFT FABRIC", title "Fabric Data Engineer Associate".
   - Verifies official topics breakdown ("Ingest and transform data", etc.).
4. **Step 2 (Launch Study Mode)**:
   - Click "Modo Prática (Feedback)" (`start-study-mode-btn`).
5. **Step 3 (Transition to ExamScreen)**:
   - View transitions to `ExamScreen`.
   - Question components render.
   - Active session is persisted in storage with `config.mode === 'study'` and `config.certification === 'DP-700'`.

#### Scenario 2: Hub Card Click ➔ Dedicated Setup ➔ Official Simulation (F1, F3, F5, F9, F12)
1. **Precondition**:
   - `window.history.pushState({}, '', '/simulados')`.
   - Render `<App />`.
2. **Step 1 (Hub Display)**:
   - HubScreen displays active exams (DP-900, DP-700, DP-600).
   - Exam cards do NOT contain direct action buttons.
3. **Step 2 (Exam Card Selection)**:
   - Click DP-700 card.
   - `window.location.pathname` updates to `/simulados/dp-700`.
   - Dedicated screen for DP-700 is displayed.
4. **Step 3 (Launch Official Simulation)**:
   - Click "Iniciar Modo Simulado Real".
   - Transitions to `ExamScreen`.
   - Verifies timed exam is active (90-minute countdown) and `config.mode === 'official'`.

#### Scenario 3: Bidirectional Navigation & Browser History Sync (F1, F8, F9, F10)
1. **Precondition**:
   - Start at `/simulados`. Render `<App />`.
2. **Step 1 (Navigate to DP-700)**:
   - Click DP-700 card.
   - Path becomes `/simulados/dp-700`. Dedicated screen is displayed.
3. **Step 2 (Return via Hub Button)**:
   - Click "Voltar aos Simulados" (`return-to-hub-btn`).
   - Path returns to `/simulados`. HubScreen is displayed.
4. **Step 3 (Navigate to DP-600)**:
   - Click DP-600 card.
   - Path becomes `/simulados/dp-600`. DP-600 dedicated screen is displayed.
5. **Step 4 (Browser Back Button / `popstate`)**:
   - Trigger browser back:
     ```typescript
     window.history.back();
     window.dispatchEvent(new PopStateEvent('popstate'));
     ```
   - App responds to `popstate` event.
   - View returns to HubScreen without full page reload.

#### Scenario 4: Paused DP-700 Session Resumption on Dedicated Screen (F3, F11, F12)
1. **Precondition**:
   - Pre-populate storage with active session for DP-700 at `currentIndex = 2` with 2 answered questions.
   - Set URL to `/simulados/dp-700`.
   - Render `<App />`.
2. **Step 1 (Resumption Alert)**:
   - Dedicated screen displays resumption banner with progress (2 questions answered).
3. **Step 2 (Resume Action)**:
   - Click "Retomar Simulado Pausado".
4. **Step 3 (Resumption in ExamScreen)**:
   - Transitions to `ExamScreen`.
   - Current question is at index 2.
   - Previous answers and flags are preserved.

#### Scenario 5: Paused Session Discard followed by Custom Simulation Launch (F7, F11, F12)
1. **Precondition**:
   - Active session exists for DP-700.
   - Set URL to `/simulados/dp-700`.
   - Mock `window.confirm` to return `true`.
   - Render `<App />`.
2. **Step 1 (Discard Session)**:
   - Click "Descartar sessão".
   - `clearActiveExamSession()` is called; `getActiveExamSession()` returns `null`.
   - Resumption alert disappears from the screen.
3. **Step 2 (Launch Custom Mode)**:
   - Open custom mode configuration.
   - Select topic `ingest-and-transform`, count `15`, mode `study`.
   - Click "Iniciar Simulado".
4. **Step 3 (Running Custom Exam)**:
   - Transitions to `ExamScreen`.
   - Exactly 15 questions filtered for `ingest-and-transform` are presented.

#### Scenario 6: URL Slug Resilience and Case-Insensitivity (F9)
1. **Case-Insensitivity**:
   - Setting URL to `/simulados/DP-700` loads DP-700 dedicated screen correctly.
2. **Trailing Slash Support**:
   - Setting URL to `/simulados/dp-700/` loads DP-700 dedicated screen correctly.
3. **Invalid Slug Graceful Fallback**:
   - Setting URL to `/simulados/unknown-exam-999` does not crash; falls back gracefully to HubScreen (`/simulados`).

---

## 5. jsdom, Browser History, and React Component Technical Guidelines

### 5.1 Manipulating `window.location` and `window.history` in jsdom
Under Vitest with jsdom:
1. **Setting Initial Route**:
   ```typescript
   window.history.pushState({}, '', '/simulados/dp-700');
   ```
   *Do not assign to `window.location.href` directly as jsdom treats it as an unhandled navigation.*
2. **Simulating Browser Back/Forward**:
   ```typescript
   window.history.back();
   window.dispatchEvent(new PopStateEvent('popstate'));
   ```
   *In jsdom, dispatching `PopStateEvent` ensures the React `popstate` event listener executes synchronously.*
3. **Resetting State Between Tests**:
   ```typescript
   afterEach(() => {
     window.history.replaceState({}, '', '/');
     localStorage.clear();
     sessionStorage.clear();
     vi.restoreAllMocks();
   });
   ```

### 5.2 Mocking Strategy for `<App />` Integration Tests
When mounting `<App />` in Tier 4 tests, mock dependencies to prevent network calls and authentication delays:
1. **Mock `useAuth`**:
   ```typescript
   vi.mock('../hooks/useAuth', () => ({
     useAuth: () => ({
       user: { uid: 'test-user', displayName: 'Estudante Azure', email: 'user@zenith.com' },
       isAdmin: false,
       loading: false,
     }),
   }));
   ```
2. **Mock `useQuestions` or `getExamSessionApi`**:
   Ensure `useQuestions('ALL')` returns predefined mock questions for DP-900, DP-700, and DP-600 with `isLoading: false`.
3. **Mock `window.confirm`**:
   ```typescript
   vi.spyOn(window, 'confirm').mockReturnValue(true);
   ```
4. **Wrap in `QueryClientProvider`**:
   ```tsx
   const queryClient = new QueryClient({
     defaultOptions: { queries: { retry: false } },
   });
   render(
     <QueryClientProvider client={queryClient}>
       <App />
     </QueryClientProvider>
   );
   ```

---

## 6. Requirement Traceability Matrix

| Requirement | Description | Tier 3 Test Cases | Tier 4 Scenarios |
|-------------|-------------|-------------------|------------------|
| **R1** | Grade Visual de Exames no Hub | Verified in Hub | Scenario 2 |
| **R2** | Navegação e Roteamento Dedicado | Test 3.12 | Scenarios 1, 2, 3, 6 |
| **R3** | Tela Dedicada de Configuração | Tests 3.6, 3.7, 3.8, 3.9, 3.10, 3.11 | Scenarios 1, 2, 5 |
| **R4** | Suporte a Sessão Ativa & Execução | Tests 3.1, 3.2, 3.3, 3.4, 3.5 | Scenarios 4, 5 |
| **R5** | Integridade do Monorepo & Testes | All 12 tests pass | All 6 scenarios pass |
