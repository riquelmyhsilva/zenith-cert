# Dispatch: Worker 1 (M1 Implementation — ExamCard & HubScreen Refactor)

## Context
Milestone 1 of Zenith Cert refactoring: Hub Grid & Clean ExamCard (Requirement R1).

## Mandatory Reference Documents
- Read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first.
- Read `/home/rx/Documents/zenith-cert/PROJECT.md`.
- Read `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md`.
- Read Explorer findings:
  - `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1/handoff.md`
  - `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2/handoff.md`
  - `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_3/handoff.md`

## File Ownership Boundaries
You have exclusive write ownership of:
- `apps/web/src/components/ui/ExamCard.tsx`
- `apps/web/src/screens/HubScreen.tsx`
- `apps/web/src/test/exam-card.test.tsx` (and any new test files for HubScreen in `apps/web/src/test/` if needed)
Do NOT modify files owned by other milestones (e.g., `App.tsx` or `@zenith-cert/shared`).

## Implementation Instructions

### 1. `apps/web/src/components/ui/ExamCard.tsx`:
- Refactor `ExamCard` to be a clean, modern visual entry point without direct action buttons or start modals inside the card.
- Remove all 5 direct action buttons:
  - `start-official-exam-btn-*`
  - `start-study-exam-btn-*`
  - `customize-exam-btn-*`
  - `start-full-exam-btn-*`
  - `start-debug-exam-btn*`
- Update `ExamCardProps`:
  ```typescript
  export interface ExamCardProps {
    exam: ExamDefinition;
    questions?: Question[];
    onSelectExam?: (exam: ExamDefinition) => void;
    // Optional legacy props maintained for compatibility
    onStartExam?: (config: ExamConfig) => void;
    onCustomize?: (exam: ExamDefinition) => void;
    isAdmin?: boolean;
    onOpenDebug?: (exam: ExamDefinition) => void;
  }
  ```
- Active Exam Card (`DP-900`, `DP-700`, `DP-600`):
  - Container must be interactive: `role="button"`, `tabIndex={0}`, `cursor-pointer`, `onClick={() => onSelectExam?.(exam)}`, plus keyboard navigation (`Enter` / `Space`).
  - Container must have `data-testid={`exam-card-${exam.id.toLowerCase()}`}`.
  - Display badge (e.g. `exam.badge`), provider (e.g. `exam.provider`), status pill (`ATIVO`), title (`exam.title`), description (`exam.description`).
  - Display summary metric pills: duration (`${timeLimit} min`), official questions (`${questionCount}Q oficial`), question bank count if available (`${total}Q no banco`), official domains count (`${exam.topics.length} domínios`).
  - Include visual affordance footer: "Configurar simulado →".
- Coming Soon Card (`AZ-900`, `AI-900`):
  - Non-clickable: `data-testid={`exam-card-${exam.id.toLowerCase()}`}`, `opacity-70`, `cursor-default`, does not trigger `onSelectExam`.
  - Display badge, provider, title, description, and uppercase "EM PREPARAÇÃO" badge.

### 2. `apps/web/src/screens/HubScreen.tsx`:
- Update `HubScreenProps` to include `onSelectExam?: (exam: ExamDefinition) => void` and make `onStartExam?: (config: ExamConfig) => void` optional.
- Render active exams in the grid passing `onSelectExam={onSelectExam}` and `questions={allQuestions}` to `<ExamCard />`. Do not pass button action props to `ExamCard`.
- Preserve existing header (`AppHeader`), stats bar (`stats-to-analytics-btn`), review summary banner (`hub-review-card`, `hub-open-review-btn`), and active session resumption banner (`resumption-card`, `resume-exam-btn`, `discard-session-btn`) intact.
- **Admin Debug Entry (Test Safeguard)**:
  `apps/web/src/test/admin-debug-exam.test.tsx` tests `<HubScreen isAdmin={true} ... />` directly and expects `data-testid="start-debug-exam-btn"`.
  Render an Admin Debug banner/panel directly in `HubScreen` (above the available certifications grid) when `isAdmin === true` containing `data-testid="start-debug-exam-btn"` that opens `DebugExamSetup`. When `isAdmin === false`, do not render this button.

### 3. `apps/web/src/test/exam-card.test.tsx`:
- Update `exam-card.test.tsx` to verify:
  1. Active card clean rendering (badge, title, provider, description, topic breakdown/pills).
  2. Absence of all legacy direct action buttons (`start-official-exam-btn`, `start-study-exam-btn`, `customize-exam-btn`, `start-full-exam-btn`, `start-debug-exam-btn`).
  3. Clicking active card triggers `onSelectExam(exam)`.
  4. Keyboard navigation (Enter key) on active card triggers `onSelectExam(exam)`.
  5. Coming soon card renders "EM PREPARAÇÃO" and does NOT trigger `onSelectExam` on click.
  6. HubScreen propagates `onSelectExam` when active card in grid is clicked.

### 4. Verification Requirements:
Run and verify:
1. `npm run test --workspace=@zenith-cert/web` (must pass 100% of tests, zero regressions across all 30+ test files).
2. `npm run build` (must pass with 0 errors across `@zenith-cert/shared`, `@zenith-cert/web`, and `functions`).

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Reporting
Write your complete report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m1_1/handoff.md` with:
- Files modified
- Exact verification commands executed and raw outputs
- Confirmation that tests pass and build succeeds
Then notify orchestrator via `send_message`.

## 2026-09-11T23:53:00Z
Read your assignment in /home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m1_1/DISPATCH.md.
Also read /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md (mandatory), /home/rx/Documents/zenith-cert/PROJECT.md, and /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md.
Review explorer handoffs at:
- /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1/handoff.md
- /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2/handoff.md
- /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_3/handoff.md

Your exclusive write files:
- apps/web/src/components/ui/ExamCard.tsx
- apps/web/src/screens/HubScreen.tsx
- apps/web/src/test/exam-card.test.tsx

