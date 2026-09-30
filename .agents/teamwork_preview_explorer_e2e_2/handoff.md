# Handoff Report: Explorer 2 (Tier 3 & Tier 4 E2E Test Specifications)

## 1. Observation
- **Baseline Test Suite**: Ran `npm run test --workspace=@zenith-cert/web`. Tool execution output:
  ```
  Test Files  30 passed (30)
       Tests  231 passed (231)
    Duration  32.78s
  ```
- **Routing Implementation**: In `apps/web/src/App.tsx`:
  - Lines 30: `type ViewMode = 'hub' | 'analytics' | 'review' | 'exam' | 'results';`
  - Lines 40-41: `const [view, setView] = useState<ViewMode>('hub'); const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(getActiveExamSession);`
  - No `react-router-dom` or `window.location` / `window.history` routing is currently implemented in `App.tsx`. View switching is currently handled entirely via React local state.
- **Session Lifecycle & Overwrite Protection**: In `apps/web/src/App.tsx` lines 181-192:
  ```typescript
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
  ```
- **Exam Definitions Registry**: In `packages/shared/src/exam-registry.ts` lines 27-180:
  - `DP-900` (40Q, 60min, active, 4 topics)
  - `DP-700` (45Q, 90min, active, 4 topics)
  - `DP-600` (45Q, 90min, active, 4 topics)
  - `AZ-900` (coming_soon)
  - `AI-900` (coming_soon)
- **Firebase Hosting SPA Configuration**: In `firebase.json` lines 54-57:
  ```json
  {
    "source": "**",
    "destination": "/index.html"
  }
  ```
- **Existing Integration Test Precedent**: `apps/web/src/test/session-persistence-resume.test.tsx` (lines 166-206) tests resumption banner and overwrite modal; `apps/web/src/test/review-navigation-integration.test.tsx` tests cross-screen button triggers.

---

## 2. Logic Chain
1. **From Observation on `firebase.json` & `App.tsx`**: Since Firebase Hosting rewrites all paths (`**`) to `/index.html` and `App.tsx` is the single SPA root, routing to `/simulados/:examId` must be coordinated in `App.tsx` by reading `window.location.pathname` and listening to `popstate` events.
2. **From Observation on `exam-registry.ts` & `PROJECT.md`**: Clicking an exam card in `HubScreen` must invoke `onSelectExam(exam)`, which will push `/simulados/:examId` into browser history and render `ExamDetailScreen` with that exam definition.
3. **From Observation on `App.tsx` session management**: `ExamDetailScreen` must render an active session alert when an active session for the selected exam exists. When "Retomar Simulado Pausado" is clicked, it must invoke `onResumeExam()` to load the paused session into `ExamScreen`. When "Descartar sessão" is clicked, it must clear the session via `onDiscardSession()`.
4. **From Observation on `ExamConfig` & `CustomExamModal.tsx`**: Launching any of the 3 modes from `ExamDetailScreen` must invoke `onStartExam(config)`. For Official mode: `timeLimitMinutes = exam.officialConfig.timeLimitMinutes`, `count = exam.officialConfig.questionCount`, `mode = 'official'`. For Study mode: `timeLimitMinutes = 0`, `mode = 'study'`. For Custom mode: user-selected topic, count, and mode are passed.
5. **From Observation on jsdom environment in Vitest**: Tests mounting `<App />` for Tier 4 can manipulate `window.history.pushState({}, '', path)` before rendering to test direct landing, and dispatch `PopStateEvent` after `window.history.back()` to verify browser history synchronization.

---

## 3. Caveats
- **Pending Implementation of Milestone 1, 2, and 3**: `ExamDetailScreen.tsx`, clean `ExamCard.tsx` (without action buttons), and SPA routing in `App.tsx` are currently planned tasks in M1-M3. The test specifications in this report define the exact contract and expected assertions against which those implementations will be validated.
- **`window.confirm` in Discard Flow**: The session discard handler in `App.tsx` prompts via `window.confirm(...)`. Tests must spy on `window.confirm` to return `true` when testing discard, and `false` when testing cancellation.

---

## 4. Conclusion
1. **Tier 3 (`dedicated-exam-integration.test.tsx`)**: Specified 12 robust test cases covering active session alert display, resumption, discarding, official simulation launch with exact exam config, study mode launch, custom mode configuration with domain and count filters, and return-to-hub callback.
2. **Tier 4 (`exam-flow-navigation.test.tsx`)**: Specified 6 real-world end-to-end scenarios covering direct URL landing (`/simulados/dp-700`), Hub card click to dedicated page, bidirectional browser history (`popstate` and back/forward), paused session resumption on dedicated screen, session discard followed by custom launch, and URL case-insensitivity/fallback.
3. Full findings and technical details are documented in `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2/report.md`.

---

## 5. Verification Method
- **To verify existing test suite**:
  ```bash
  npm run test --workspace=@zenith-cert/web
  ```
  Expected: All 30 existing test files and 231 tests pass with exit code 0.
- **To verify test specification document**:
  Inspect `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2/report.md`.
- **Invalidation Condition**: If the props contract of `ExamDetailScreen` or the routing paths in `PROJECT.md` change, the test specs must be updated accordingly.
