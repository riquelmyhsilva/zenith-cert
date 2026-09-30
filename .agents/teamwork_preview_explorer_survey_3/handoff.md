# Test & Build Setup Survey Report

**Agent**: `explorer_survey_3`  
**Workspace**: `/home/rx/Documents/zenith-cert`  
**Date**: 2026-09-11T23:45:00Z  
**Target Milestone**: Survey Phase (Exam Selection & Dedicated Exam Flow Refactoring)

---

## 1. Observation

### 1.1 Test Suite Structure & Inventory
- **Location**: All tests reside under `apps/web/src/test/`. There are currently **30 test files** and **1 setup file** (`setup.ts`).
- **Complete Test File Inventory (30 files)**:
  1. `apps/web/src/test/admin-debug-exam.test.tsx` (10 tests)
  2. `apps/web/src/test/admin-debug.test.tsx` (8 tests)
  3. `apps/web/src/test/admin-review-toggle.test.tsx` (13 tests)
  4. `apps/web/src/test/admin-verify-toggle.test.tsx` (14 tests)
  5. `apps/web/src/test/analytics-dashboard.test.tsx` (6 tests)
  6. `apps/web/src/test/analytics.test.ts` (5 tests)
  7. `apps/web/src/test/app-header.test.tsx` (6 tests)
  8. `apps/web/src/test/exam-card.test.tsx` (2 tests)
  9. `apps/web/src/test/exam-layout-scroll.test.tsx` (4 tests)
  10. `apps/web/src/test/exam-official-grading-regression.test.ts` (5 tests)
  11. `apps/web/src/test/exam-registry.test.ts` (6 tests)
  12. `apps/web/src/test/exam-submission-idempotency.test.tsx` (3 tests)
  13. `apps/web/src/test/exit-confirmation-modal.test.tsx` (9 tests)
  14. `apps/web/src/test/feedback-schemas.test.ts` (6 tests)
  15. `apps/web/src/test/feedback-service.test.ts` (4 tests)
  16. `apps/web/src/test/google-oauth-button.test.tsx` (6 tests)
  17. `apps/web/src/test/grading.test.ts` (4 tests)
  18. `apps/web/src/test/question-components.test.tsx` (8 tests)
  19. `apps/web/src/test/question-editor-modal.test.tsx` (29 tests)
  20. `apps/web/src/test/question-image-rendering.test.tsx` (6 tests)
  21. `apps/web/src/test/question-schemas.test.ts` (20 tests)
  22. `apps/web/src/test/report-feedback.test.tsx` (7 tests)
  23. `apps/web/src/test/results-detailed-breakdown.test.tsx` (6 tests)
  24. `apps/web/src/test/review-navigation-integration.test.tsx` (3 tests)
  25. `apps/web/src/test/review-screen.test.tsx` (10 tests)
  26. `apps/web/src/test/review-service.test.ts` (6 tests)
  27. `apps/web/src/test/security-flow.test.ts` (7 tests)
  28. `apps/web/src/test/session-persistence-resume.test.tsx` (10 tests)
  29. `apps/web/src/test/sticky-progress-header.test.tsx` (6 tests)
  30. `apps/web/src/test/use-questions.test.tsx` (2 tests)

### 1.2 Test Execution Command & Verification Results
- **Command**: `npm run test --workspace=@zenith-cert/web` (delegates to `vitest run` defined in `apps/web/package.json:10`).
- **Verbatim Output**:
  ```text
  Test Files  30 passed (30)
       Tests  231 passed (231)
    Duration  15.07s
  ```
- **Exit Code**: `0`. All 231 existing tests across 30 test files pass unconditionally.

### 1.3 Test Setup & Vitest Configuration
- **Vitest Config Location**: Embedded directly in `apps/web/vite.config.ts`:
  ```ts
  // apps/web/vite.config.ts:24-28
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  }
  ```
- **Path Aliases**:
  - `'@' -> path.resolve(__dirname, './src')`
  - `'@zenith-cert/shared' -> path.resolve(__dirname, '../../packages/shared/src/index.ts')`
- **Global Setup File**: `apps/web/src/test/setup.ts`:
  ```ts
  // apps/web/src/test/setup.ts:1
  import '@testing-library/jest-dom';
  ```
- **Test Helpers & Mocks**:
  - There is no central mock directory (e.g. `__mocks__`). Mocks are defined inlined per test file using Vitest APIs:
    - Auth mocking: `vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: ... }) }))`
    - Firebase Client mocking: `vi.mock('../lib/firebase', () => ({ auth: ..., db: {} }))`
    - Firestore SDK mocking: `vi.mock('firebase/firestore', () => ({ doc: vi.fn(), getDoc: vi.fn(), ... }))`
    - API client mocking: `vi.mock('../lib/api', () => ({ getExamSessionApi: vi.fn(), ... }))`

### 1.4 Monorepo Build Setup & Verification Results
- **Root Build Command**: `npm run build` (runs `npm run build --workspaces --if-present`).
- **Workspaces Configured**:
  1. `@zenith-cert/shared`:
     - Path: `packages/shared`
     - Script: `"build": "tsc"`
     - Extends: `../../tsconfig.base.json` (`target: "ES2022"`, `module: "ESNext"`, `composite: true`)
     - Output: Type-checking and declaration emission for shared library.
  2. `@zenith-cert/web`:
     - Path: `apps/web`
     - Script: `"build": "tsc -b && vite build"`
     - Extends: `../../tsconfig.base.json`
     - Output: Produces `apps/web/dist/` (HTML, CSS, JS bundle).
     - Vite bundle build completed in 24.53s (`dist/index.html 1.00 kB`, `dist/assets/index-*.css 29.16 kB`, `dist/assets/index-*.js 1,164.10 kB`).
  3. `@zenith-cert/functions`:
     - Path: `functions`
     - Script: `"build": "esbuild src/index.ts --bundle --platform=node --target=node20 --format=esm --outfile=lib/index.js --external:firebase-admin --external:firebase-functions --external:zod"`
     - Output: Bundles backend functions to `lib/index.js` (22.1 kB) in 47ms.
- **Exit Code**: `0`. The production build succeeds across all workspaces without type errors.

### 1.5 Existing Exam Presentation & Routing Architecture
- **Navigation State in `apps/web/src/App.tsx`**:
  - `type ViewMode = 'hub' | 'analytics' | 'review' | 'exam' | 'results';` (lines 30, 40).
  - Navigation between views currently uses React local state (`view` string), with zero URL synchronization or browser history (`pushState` / `popstate`).
  - Although `react-router-dom: ^6.28.0` is listed in `apps/web/package.json:24`, it is currently unused in `App.tsx` or `main.tsx`.
  - `firebase.json:54-57` already provides the SPA fallback wildcard rewrite (`"source": "**", "destination": "/index.html"`).
- **Current `ExamCard.tsx` (`apps/web/src/components/ui/ExamCard.tsx:98-176`)**:
  - Renders 4 immediate action buttons inside every active card:
    1. `start-official-exam-btn-${exam.id.toLowerCase()}` ("Iniciar Modo Simulado Real")
    2. `start-study-exam-btn-${exam.id.toLowerCase()}` ("Modo Prática (Feedback)")
    3. `customize-exam-btn-${exam.id.toLowerCase()}` ("Personalizar")
    4. `start-full-exam-btn-${exam.id.toLowerCase()}` ("Banco Completo")
    5. Admin debug button: `start-debug-exam-btn` (when `isAdmin=true`)
- **Current `exam-card.test.tsx` (`apps/web/src/test/exam-card.test.tsx:53-83`)**:
  - Verifies presence and click behaviors of `start-official-exam-btn-dp-700`, `start-study-exam-btn-dp-700`, `customize-exam-btn-dp-700`, and `start-full-exam-btn-dp-700`.

---

## 2. Logic Chain

1. **Premise**: Requirement R1 explicitly specifies:
   *"A tela de Simulados deve apresentar uma grade limpa e moderna dos exames (ativos e em preparação) sem botões de início imediato ou modais diretos nos cards. Cada card de exame deve destacar a identificação da certificação... funcionando como ponto de entrada clicável para a página dedicada do respectivo exame."*
   - Direct connection to Observation 1.5: `ExamCard.tsx` currently renders 4 action buttons and an admin debug button directly inside the card body.
   - Direct connection to Observation 1.1 & 1.5: `apps/web/src/test/exam-card.test.tsx` currently asserts the existence and click handling of these 4 action buttons.
   - Inference: Refactoring `ExamCard.tsx` to conform to R1 will immediately break `apps/web/src/test/exam-card.test.tsx` unless the test file is updated in tandem.

2. **Premise**: Requirement R2 & R3 specify:
   *"Ao selecionar um exame na grade (ex: DP-700), o sistema deve navegar para uma tela/página dedicada (ex: `/simulados/dp-700`), mantendo compatibilidade com histórico de navegação do navegador (botão voltar / URL direta)... A tela dedicada da certificação deve exibir a visão estruturada do exame selecionado... e disponibilizar a seleção clara do modo de execução desejado (Modo Simulado Oficial, Modo Prática / Estudo, Modo Personalizado)."*
   - Direct connection to Observation 1.5: Currently, there is NO dedicated exam screen file in `apps/web/src/screens/` (only `HubScreen`, `ExamScreen`, `ResultsScreen`, `ReviewScreen`, `AnalyticsScreen`, `AuthScreen`), NO URL routing (view is held in React state), and NO tests verifying routing or dedicated exam configuration.
   - Direct connection to Observation 1.3: `react-router-dom` is installed, and `firebase.json` already supports SPA rewrites (`"source": "**", "destination": "/index.html"`).
   - Inference: A new screen/component (`ExamDetailScreen` or equivalent) and URL-compatible routing mechanism must be created, accompanied by comprehensive new tests across all test tiers.

3. **Premise**: Requirement R4 specifies:
   *"Caso haja uma sessão ativa/pausada para o exame selecionado, a interface deve alertar o usuário e disponibilizar as opções de retomar a sessão em andamento ou descartá-la para iniciar uma nova tentativa."*
   - Direct connection to Observation 1.1: `session-persistence-resume.test.tsx` currently tests the resumption card only in `HubScreen`.
   - Inference: When navigating to a specific exam's dedicated page, if that exam has an active/paused session, the alert, resume, and discard flows must be supported on that dedicated page and covered by integration tests.

4. **Premise**: Admin Debug Exam integration (`admin-debug-exam.test.tsx` lines 105-145):
   - Direct connection to Observation 1.1: `apps/web/src/test/admin-debug-exam.test.tsx` tests the presence of `screen.getByTestId('start-debug-exam-btn')` within `HubScreen`.
   - Inference: If debug execution moves to the dedicated exam screen or changes testId / entry point, `admin-debug-exam.test.tsx` must be updated to prevent regression.

---

## 3. Caveats

1. **Routing Mechanism Choice**:
   - `react-router-dom` (v6.28.0) is present in `package.json`, but the entire application currently coordinates screens via top-level state in `App.tsx` (`setView('hub' | 'analytics' | 'review' | 'exam' | 'results')`).
   - The team can either integrate `react-router-dom` with a router provider, or implement lightweight browser history sync (`window.history.pushState` / `popstate` / `window.location.pathname`) in `App.tsx`. Both approaches are compatible with Vitest jsdom tests and Firebase Hosting, but the test suite mocks must match the chosen paradigm (e.g. `MemoryRouter` vs `window.history` spys).
2. **Dynamic Question Counts vs Pre-loaded Bank**:
   - In `HubScreen.tsx`, questions for all active exams are passed via `useQuestions('ALL')`. If an exam is selected, `computeExamTopicCounts(questions, exam)` computes live topic breakdown counts. The new dedicated exam screen must receive or fetch these questions seamlessly.
3. **Emulator / Network Dependencies**:
   - All 231 tests currently run completely in-memory in jsdom without requiring running Firebase emulators. Any new tests for the dedicated exam screen and routing must maintain this offline, fast execution hermeticity.

---

## 4. Conclusion

### 4.1 Test Suite Status
- **Current Health**: 100% passing (30/30 test files, 231/231 tests).
- **Monorepo Build Health**: 100% passing across `@zenith-cert/shared`, `@zenith-cert/web`, and `@zenith-cert/functions`.

### 4.2 Tests Requiring Refactoring / Updates
| Test File | Current Behavior Tested | Required Change / Refactor |
|---|---|---|
| `apps/web/src/test/exam-card.test.tsx` | Asserts action buttons (`start-official-exam-btn-dp-700`, `start-study-exam-btn-dp-700`, `customize-exam-btn-dp-700`, `start-full-exam-btn-dp-700`) on the card. | Refactor to verify that cards are clean (no direct start buttons), display badge/provider/title/description/status, and that clicking the card triggers selection/navigation (`onSelectExam` or link). |
| `apps/web/src/test/admin-debug-exam.test.tsx` | Asserts `start-debug-exam-btn` renders on `HubScreen` via `ExamCard`. | If debug trigger is moved into the dedicated exam page, update `admin-debug-exam.test.tsx` to verify debug access on the dedicated screen (or retain an admin access pathway in Hub if desired). |
| `apps/web/src/test/session-persistence-resume.test.tsx` | Tests resumption card solely on `HubScreen`. | Extend or complement with tests for the resumption banner / alert inside the dedicated exam view. |

### 4.3 Test Gaps for 4-Tier E2E and Unit Test Plan
To satisfy Acceptance Criteria with high assurance, the following test plan must be implemented:

#### Tier 1: Unit & Model Tests
- **Test File**: `apps/web/src/test/routing-helpers.test.ts` (or `exam-navigation.test.ts`)
  - Parse exam path parameters (e.g. `/simulados/dp-700` -> `DP-700`, `/simulados/dp-900` -> `DP-900`, `/simulados/dp-600` -> `DP-600`).
  - Validate case-insensitivity and invalid path fallback.
  - Verify exam config generator for Official, Study, and Custom modes.

#### Tier 2: Isolated Component Tests
- **Test File**: `apps/web/src/test/exam-card.test.tsx` (updated)
  - Verify active exam card visual hierarchy (badge, provider, title, description, topics chip).
  - Verify absence of direct execution buttons.
  - Verify card click triggers `onSelectExam(exam)`.
  - Verify `coming_soon` cards show "EM PREPARAÇÃO" and are non-navigable / disabled.
- **Test File**: `apps/web/src/test/exam-detail-screen.test.tsx` (new component/screen test)
  - Renders exam metadata: Title, provider, detailed description, official topic breakdown with questions count and estimated time.
  - Renders back/return button to Hub.
  - Renders mode selection tabs/cards:
    1. Official Simulation (e.g. 45Q, 90 min, timer enabled)
    2. Practice / Study mode (no strict timer, instant feedback)
    3. Custom mode (domain selection dropdown/chips, question count selector)
  - Validates mode-specific parameter passing to `onStartExam`.

#### Tier 3: Screen & Integration Tests
- **Test File**: `apps/web/src/test/dedicated-exam-integration.test.tsx` (new integration test)
  - **Active Session Alert**: When an active session exists for DP-700, entering DP-700 dedicated page displays resumption alert with resume and discard buttons.
  - **Resuming Session**: Clicking resume triggers `onResumeExam` with active session state.
  - **Discarding Session**: Clicking discard confirms and clears active session.
  - **Custom Configuration Integration**: User selects specific topic and custom count -> clicks start -> `onStartExam` receives exact `ExamConfig`.
  - **Non-existent Exam Handling**: Accessing unknown exam ID displays friendly error with button to return to Hub.

#### Tier 4: Browser History & E2E Navigation Flow Tests
- **Test File**: `apps/web/src/test/exam-flow-navigation.test.tsx` (new flow test)
  - **Hub -> Exam Detail Flow**: From Hub, user clicks DP-700 card -> Dedicated page renders -> URL updates to `/simulados/dp-700`.
  - **Return Navigation**: User clicks "Voltar para Simulados" -> Hub renders -> URL updates to `/` or `/simulados`.
  - **Browser History Integration**: Simulates `window.history.back()` / `popstate` event from `/simulados/dp-700` -> verifies navigation back to Hub.
  - **Direct URL Load**: Simulates landing on `/simulados/dp-700` directly -> mounts dedicated screen for DP-700 without crashing.
  - **Complete Exam Launch Flow**: Hub -> DP-700 -> Select Study Mode -> Start Exam -> `ExamScreen` mounts with DP-700 questions -> Exit -> Return cleanly.

---

## 5. Verification Method

### 5.1 Verification Commands
1. **Run Full Test Suite**:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   - Success condition: All test files pass with 0 failures.
2. **Run Monorepo Typecheck & Production Build**:
   ```bash
   npm run build
   ```
   - Success condition: `@zenith-cert/shared`, `@zenith-cert/web`, and `@zenith-cert/functions` all compile with exit code 0.
3. **Specific Component & Navigation Test Target**:
   ```bash
   npx vitest run src/test/exam-card.test.tsx
   ```

### 5.2 Files to Inspect During Implementation
- `apps/web/src/components/ui/ExamCard.tsx`: Ensure action buttons are replaced with clean card click target.
- `apps/web/src/screens/HubScreen.tsx`: Ensure card click routes to dedicated exam view.
- `apps/web/src/screens/ExamDetailScreen.tsx` (or new dedicated screen): Verify metadata, official/study/custom mode selector, active session resumption alert, and return button.
- `apps/web/src/App.tsx`: Verify routing integration and browser history listener (`popstate`).
- `apps/web/src/test/exam-card.test.tsx`: Verify test reflects clean card contract.
- New test files in `apps/web/src/test/`: Verify 4-tier plan test coverage.

### 5.3 Invalidation Conditions
- Any test in `apps/web/src/test/` failing during `npm run test --workspace=@zenith-cert/web`.
- Any TypeScript error during `npm run build`.
- Action buttons still remaining on `ExamCard` in the Hub.
- Lack of browser history support when navigating between Hub and dedicated exam page.
