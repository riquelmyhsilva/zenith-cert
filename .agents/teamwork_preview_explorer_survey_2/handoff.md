# Survey Report: Zenith Cert Exam Selection & Navigation Architecture

**Agent**: explorer_survey_2  
**Date**: 2026-09-11T23:45:00Z  
**Scope**: `apps/web/src/`, `firebase.json`, `packages/shared/src/exam-registry.ts`, and associated unit/integration tests.

---

## 1. Observation

### 1.1 Routing Setup & SPA Configuration
- **Package Dependencies** (`apps/web/package.json` line 24):
  `"react-router-dom": "^6.28.0"` is installed as a direct production dependency in `@zenith-cert/web`.
- **Application Entry Point** (`apps/web/src/main.tsx` lines 16-22):
  ```tsx
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </React.StrictMode>
  );
  ```
  `<App />` is currently rendered without a router provider (`BrowserRouter`, `HashRouter`, or `createBrowserRouter`).
- **View Switching State** (`apps/web/src/App.tsx` lines 30-55 and 402-470):
  Screen navigation is purely controlled by local React state:
  ```tsx
  type ViewMode = 'hub' | 'analytics' | 'review' | 'exam' | 'results';
  const [view, setView] = useState<ViewMode>('hub');
  ```
  Switching views is done via callbacks: `setView('analytics')`, `setView('review')`, `setView('exam')`, `setView('results')`, `setView('hub')`.
- **Browser History & URL**:
  `window.history.pushState` or browser history events are not invoked. The browser URL remains on `/` regardless of whether the user is on the Hub, Telemetria, Caderno de Revisão, or taking an exam. Browser "Back" and "Forward" buttons do not navigate between application screens.
- **Firebase Hosting Configuration** (`firebase.json` lines 40-57):
  ```json
  "rewrites": [
    {
      "source": "/api/getExamSession",
      "function": {
        "functionId": "getExamSession"
      }
    },
    {
      "source": "/api/submitExamAttempt",
      "function": {
        "functionId": "submitExamAttempt"
      }
    },
    {
      "source": "**",
      "destination": "/index.html"
    }
  ]
  ```
  Lines 54-56 configure a catch-all rewrite (`source: "**" -> destination: "/index.html"`). Any sub-route such as `/simulados/dp-700` is already rewritten by Firebase Hosting to `/index.html`.

### 1.2 Main 'Simulados' Page Structure & Components
- **HubScreen Container** (`apps/web/src/screens/HubScreen.tsx` lines 31-41):
  Receives:
  ```ts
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
- **Sections in HubScreen**:
  1. `<AppHeader>`: Tabs `simulados`, `revisao`, `telemetria` with badge counts and user logout.
  2. Banner & Quick Stats:
     - Aggregated stats from `exam_attempts`: total exams, average score, pass rate.
     - Telemetry redirect button (`data-testid="stats-to-analytics-btn"`).
     - Caderno de Revisão summary card (`data-testid="hub-review-card"` / `data-testid="hub-open-review-btn"`).
  3. Active Session Resumption Banner (`data-testid="resumption-card"`, lines 226-296):
     - Visible when `activeSession` is truthy.
     - Displays certification badge, mode (`Modo Prática` or `Modo Simulado`), elapsed time formatted `MM:SS`, flagged questions count, progress bar (`answeredCount` of `totalCount`, percent).
     - Action buttons: "Retomar Simulado Pausado" (`data-testid="resume-exam-btn"`) and "Descartar sessão" (`data-testid="discard-session-btn"`).
  4. Available Certifications Section ("EXAMES DISPONÍVEIS", lines 304-322):
     - Renders active exams grid (`EXAMS_REGISTRY.filter(e => e.status === 'active')`).
     - Renders `<ExamCard>` for DP-900, DP-700, DP-600.
  5. Coming Soon Section ("EM PREPARAÇÃO", lines 324-336):
     - Renders `<ExamCard>` for AZ-900, AI-900.
  6. Modals mounted in HubScreen:
     - `<CustomExamModal>`: Controlled by `isCustomModalOpen` and `selectedExamForCustom`. Offers domain filter, question count (15, 30, default, 60, all), and mode (official vs study).
     - `<DebugExamSetup>`: Controlled by `isDebugModalOpen` and `selectedExamForDebug` (admin only).
- **ExamCard Component** (`apps/web/src/components/ui/ExamCard.tsx` lines 98-176):
  Currently contains interactive action buttons inside the card:
  - Button: `Iniciar Modo Simulado Real ({questionCount}Q • {timeLimit} Minutos)` (`data-testid="start-official-exam-btn-${id}"`).
  - Button: `Modo Prática (Feedback)` (`data-testid="start-study-exam-btn-${id}"`).
  - Button: `Personalizar` (`data-testid="customize-exam-btn-${id}"`).
  - Button: `Banco Completo ({total}Q)` (`data-testid="start-full-exam-btn-${id}"`).
  - Button (Admin): `Simulado de Debug (Admin)` (`data-testid="start-debug-exam-btn"` / `data-testid="start-debug-exam-btn-${id}"`).
- **Topic Breakdown Computation** (`packages/shared/src/exam-registry.ts` lines 215-239):
  `computeExamTopicCounts(questions, exam)` filters questions by `q.certification === exam.id` and tallies counts per topic definition using pattern matching (`matchQuestionTopic`).

### 1.3 Active & Paused Session Management
- **Persistence Helper** (`apps/web/src/lib/sessionStorage.ts`):
  - Storage key: `ACTIVE_EXAM_SESSION_KEY = 'zenith_active_exam_session'`.
  - Local persistence: Writes synchronously to both `localStorage` and `sessionStorage`. Reads from `localStorage`, fallback to `sessionStorage`.
  - Cloud persistence: Saves drafts under Firestore `exam_drafts/{userId}` via `saveCloudExamDraft`, `fetchCloudExamDraft`, `deleteCloudExamDraft`.
- **ActiveExamSession Data Structure**:
  ```ts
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
- **Session Lifecycle Operations**:
  - **Auto-sync during execution** (`apps/web/src/hooks/useExamSession.ts` lines 106-128):
    Every state change (`currentIndex`, `userAnswers`, `flaggedQuestions`, `checkedQuestions`, `timeSpent`, `timeRemaining`) serializes and saves to `localStorage`.
  - **Save and Exit** (`apps/web/src/screens/ExamScreen.tsx` lines 120-141):
    When user clicks "Salvar e Continuar Depois" in `ExitConfirmationModal`, `saveCloudExamDraft(auth.currentUser.uid, currentDraft)` is called, followed by `onExit()`.
  - **Resume Session** (`apps/web/src/App.tsx` lines 206-234):
    `handleResumeExam()` retrieves session via `getActiveExamSession()`, reconstitutes missing question answers if necessary, sets state (`setActiveSession`, `setActiveQuestions`, `setActiveFullQuestions`, `setActiveConfig`), and sets `view = 'exam'`.
  - **Discard Session** (`apps/web/src/App.tsx` lines 236-244):
    `handleDiscardSession()` confirms via window prompt, invokes `clearActiveExamSession()` and `deleteCloudExamDraft(user.uid)`, and sets `activeSession = null`.
  - **Overwrite Conflict Prevention** (`apps/web/src/App.tsx` lines 181-204 & `OverwriteSessionModal.tsx`):
    If `getActiveExamSession()` exists when `handleStartExam(config)` is triggered:
    1. Holds `pendingConfig = config`.
    2. Opens `<OverwriteSessionModal>`.
    3. User can choose "Retomar Sessão Anterior" or "Substituir e Iniciar Novo Simulado".
    4. "Substituir" calls `clearActiveExamSession()` and `deleteCloudExamDraft(user.uid)`, then executes `executeStartExam(pendingConfig)`.

### 1.4 Execution Flow Transition to `ExamScreen` & `ExamConfig`
- **`ExamConfig` Interface** (`packages/shared/src/question-schemas.ts` lines 291-298):
  ```ts
  export interface ExamConfig {
    mode: "official" | "study" | "full";
    timeLimitMinutes: number;
    certification?: string;
    topic?: string | null;
    count?: number;
    isDebugMode?: boolean;
  }
  ```
- **Start Execution Flow** (`apps/web/src/App.tsx` lines 90-179):
  1. `executeStartExam(config: ExamConfig)` receives `config`.
  2. Resolves target certification: `config.certification || 'DP-900'`.
  3. Filters `allQuestions` in memory by certification.
  4. If in-memory questions are not loaded, calls `getExamSessionApi({ certification, mode, count, topic })` to load questions on-demand from Cloud Functions.
  5. If questions are available in memory, invokes `generateExamSet(questionsPool, { ... })` (`apps/web/src/hooks/useQuestions.ts` lines 126-223):
     - Matches official topic distribution weights defined in `EXAMS_REGISTRY`.
     - Shuffles questions if requested.
     - Sanitizes questions if `mode === 'official'` (removes `correctAnswers`, `correctMapping`, `explanation`).
     - Returns `{ examQuestions, fullQuestions }`.
  6. Creates `newSession: ActiveExamSession`:
     - Generates UUID `attemptId`.
     - Sets `timeRemaining = isTimed ? (config.timeLimitMinutes || 60) * 60 : 0`.
     - Initializes empty `userAnswers: {}`, `flaggedIndices: []`, `checkedIndices: []`, `currentIndex: 0`.
  7. Persists `newSession` to `localStorage` and (if authenticated and not debug) to Cloud Firestore `exam_drafts/{userId}`.
  8. Sets React state: `activeQuestions`, `activeFullQuestions`, `activeConfig`, `activeSession`.
  9. Transitions view to `'exam'` (`ExamScreen`).
- **`ExamScreen` Props & Initialization** (`apps/web/src/screens/ExamScreen.tsx` lines 26-47):
  Receives:
  ```ts
  interface ExamScreenProps {
    questions: Question[];
    fullQuestions?: Question[];
    config: ExamConfig;
    isAdmin?: boolean;
    onExit: () => void;
    onComplete: (attempt: ExamAttempt, userAnswers: UserAnswersMap, flaggedQuestions: Set<number>) => void;
  }
  ```
  `useExamSession(questions, config, onComplete, fullQuestions)` initializes timer, question navigation, answer tracking, and persistent auto-save.

### 1.5 Automated Tests & Baseline Verification
- Running `npm run test --workspace=@zenith-cert/web`:
  **30 test files passed, 231 tests passed** in 22.86s.
- Running `npm run build`:
  `@zenith-cert/shared`, `@zenith-cert/web` (Vite), and `@zenith-cert/functions` (esbuild) compile successfully with exit code 0.

---

## 2. Logic Chain

1. **Routing Strategy**:
   - `firebase.json` already has a catch-all rewrite to `/index.html`.
   - `react-router-dom` is already installed in `package.json`.
   - However, `App.tsx` currently uses `useState<ViewMode>('hub')`.
   - To satisfy R2 ("Ao selecionar um exame na grade (ex: DP-700), o sistema deve navegar para uma tela/página dedicada (ex: `/simulados/dp-700`), mantendo compatibilidade com histórico de navegação do navegador..."):
     The application must implement client-side URL routing (via `react-router-dom` or HTML5 History API) where:
     - `/` or `/simulados` renders the Hub grid.
     - `/simulados/:examId` renders the dedicated certification detail and setup screen.
     - `/telemetria` renders `AnalyticsScreen`.
     - `/revisao` renders `ReviewScreen`.
     - Browser Back/Forward navigation pops/pushes states naturally, enabling back-navigation to `/simulados`.

2. **Refactoring the Hub and `ExamCard`**:
   - Currently, `ExamCard` embeds buttons for "Iniciar Modo Simulado Real", "Modo Prática", "Personalizar", and "Banco Completo".
   - Requirement R1 explicitly states: "A tela de Simulados deve apresentar uma grade limpa e moderna dos exames (ativos e em preparação) sem botões de início imediato ou modais diretos nos cards. Cada card de exame deve destacar a identificação da certificação... funcionando como ponto de entrada clicável para a página dedicada do respectivo exame."
   - Therefore, `ExamCard` must be stripped of direct action buttons and modals. Clicking an active card must navigate to `/simulados/${exam.id.toLowerCase()}`.
   - For `apps/web/src/test/exam-card.test.tsx`, tests expecting immediate buttons will need to be updated to assert the card's role as a clickable entry point with navigation callbacks.

3. **Dedicated Exam Detail & Setup Screen**:
   - A dedicated component/screen (e.g. `ExamDetailScreen` or `ExamSetupScreen`) must be introduced for `/simulados/:examId`.
   - It will receive or resolve `exam = getExamDefinition(examId)`.
   - Per Requirement R3, it must display:
     - Header/meta: title, provider, full description, estimated time, and official question count.
     - Structured breakdown of official topics/domains with available question count per domain (via `computeExamTopicCounts`).
     - Clear selection of the 3 execution modes:
       1. **Modo Simulado Oficial**: timed (`exam.officialConfig.timeLimitMinutes`), official count (`exam.officialConfig.questionCount`), without immediate answers.
       2. **Modo Prática / Estudo**: untimed (`timeLimitMinutes: 0`), immediate feedback per question.
       3. **Modo Personalizado**: configurable question count and topic filter (inline or modal form).
     - Return button: Intuitive button to navigate back to `/simulados`.
     - Admin Debug entry: if user is admin, provide access to debug exam configuration.

4. **Session Resumption & Conflict Handling on Dedicated Screen**:
   - Per Requirement R4: If there is an active session for the selected exam (`activeSession?.config.certification?.toUpperCase() === exam.id.toUpperCase()`), the dedicated screen must prominently display the active session status with options to "Retomar Simulado" or "Descartar sessão".
   - Starting an exam with an existing active session must continue to trigger `OverwriteSessionModal` or confirmation before discarding the active draft.
   - Transition to `ExamScreen`:
     `onStartExam(config)` generates the balanced session via `generateExamSet` (or Cloud Function fallback), sets `activeSession`, and loads `ExamScreen`.

---

## 3. Caveats

1. **Multiple Active Sessions**:
   The current architecture in `sessionStorage.ts` stores a single active exam session per user (`zenith_active_exam_session` in localStorage and `exam_drafts/{userId}` in Firestore). It does not support parallel concurrent active sessions for multiple certifications simultaneously. If a user starts DP-700 while DP-900 is paused, the existing overwrite logic prompts the user to overwrite or resume.
2. **Direct URL Deep-Linking & Auth Loading**:
   If a user visits `/simulados/dp-700` directly in the browser:
   - While `authLoading` or questions are loading, the app shows the loading screen.
   - If unauthenticated, `AuthScreen` is displayed. Upon authentication, the router should preserve the deep link target `/simulados/dp-700`.
3. **Admin Debug Exam Integration**:
   `apps/web/src/test/admin-debug-exam.test.tsx` tests the presence of `start-debug-exam-btn` in `HubScreen`. When moving primary action buttons off the Hub cards into the dedicated exam page, `HubScreen` or `ExamDetailScreen` must maintain test compatibility or `admin-debug-exam.test.tsx` must be updated according to R5.
4. **Offline / Fallback Data**:
   If `allQuestions` is empty because Firestore is offline, `executeStartExam` falls back to `getExamSessionApi`. The dedicated exam screen should gracefully handle cases where `questions` is initially empty or loading.

---

## 4. Conclusion

- The codebase is clean, well-modularized, and ready for the navigation refactor.
- Firebase Hosting already contains the catch-all rewrite (`**` -> `/index.html`), so no cloud hosting infrastructure changes are needed.
- `react-router-dom` v6 is already in `package.json` dependencies and can be integrated immediately into `main.tsx` / `App.tsx`.
- The main tasks for implementation are:
  1. Wrap the app with router (`BrowserRouter` or route configuration) to support paths:
     - `/` and `/simulados` -> `HubScreen`
     - `/simulados/:examId` -> `ExamDetailScreen` (new screen)
     - `/telemetria` -> `AnalyticsScreen`
     - `/revisao` -> `ReviewScreen`
  2. Refactor `ExamCard`:
     - Remove instant start buttons and direct modals.
     - Transform the card into a clean, clickable entry point linking to `/simulados/${exam.id.toLowerCase()}`.
  3. Create `ExamDetailScreen`:
     - Display certification header, provider, metadata, and topic breakdown.
     - Offer Official Mode, Practice Mode, and Custom Mode selectors.
     - Include Active Session resumption/discard banner when a paused session exists for the exam.
     - Provide a clear "Voltar para Simulados" navigation button.
  4. Preserve all session persistence and execution mechanics:
     - `generateExamSet` and `executeStartExam` logic remains unchanged.
     - `ExamScreen` receives `ExamConfig` and starts seamlessly.
  5. Update and expand automated tests:
     - Update `apps/web/src/test/exam-card.test.tsx` to test the new card navigation.
     - Add dedicated tests for `ExamDetailScreen` and route navigation.
     - Verify `npm run test --workspace=@zenith-cert/web` (all 30+ test suites pass) and `npm run build`.

---

## 5. Verification Method

To independently verify all findings and test current repository health:

1. **Verify All Unit Tests**:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   *Expected result*: 30 test files pass, 231 tests pass.
2. **Verify Full Production Build**:
   ```bash
   npm run build
   ```
   *Expected result*: TypeScript compilation (`tsc`) and Vite bundle build finish with exit code 0 for all workspaces.
3. **Verify Firebase Hosting SPA Rewrites**:
   Inspect `firebase.json` lines 40-57 to confirm `{"source": "**", "destination": "/index.html"}` is defined.
4. **Verify React Router DOM Dependency**:
   Inspect `apps/web/package.json` line 24 to confirm `"react-router-dom": "^6.28.0"`.
5. **Verify Exam Registry Metadata**:
   Inspect `packages/shared/src/exam-registry.ts` to confirm `EXAMS_REGISTRY` entries (`DP-900`, `DP-700`, `DP-600`, `AZ-900`, `AI-900`).
