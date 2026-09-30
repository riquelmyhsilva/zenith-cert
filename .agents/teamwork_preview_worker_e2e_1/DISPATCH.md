## 2026-09-11T23:53:53Z

You are Worker E2E 1 for the E2E Testing Track of Zenith Cert.
Your working directory is: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_e2e_1

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INPUTS (READ FIRST):
1. /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md
2. /home/rx/Documents/zenith-cert/PROJECT.md
3. /home/rx/Documents/zenith-cert/TEST_INFRA.md
4. /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_e2e/SCOPE.md
5. Explorer 1 findings: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_1/report.md and handoff.md
6. Explorer 2 findings: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2/report.md and handoff.md
7. Explorer 3 findings: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_3/report.md and handoff.md

FILE OWNERSHIP:
You EXCLUSIVELY OWN and are permitted to write to:
- apps/web/src/lib/navigation.ts
- apps/web/src/test/exam-navigation.test.ts
- apps/web/src/test/exam-card.test.tsx
- apps/web/src/test/exam-detail-screen.test.tsx
- apps/web/src/test/dedicated-exam-integration.test.tsx
- apps/web/src/test/exam-flow-navigation.test.tsx

DO NOT MODIFY:
- apps/web/src/components/ui/ExamCard.tsx (owned exclusively by M1 worker)
- apps/web/src/screens/HubScreen.tsx (owned exclusively by M1 worker)
- apps/web/src/screens/ExamDetailScreen.tsx (owned exclusively by M2 worker)

YOUR MISSION:
Build the complete, opaque-box, requirement-driven test suite for Tiers 1-4 per TEST_INFRA.md and SCOPE.md:
1. Navigation Helpers (`apps/web/src/lib/navigation.ts`):
   Implement pure routing and config helpers:
   - `parseExamSlug(path: string): string | null` (supports `/simulados/:examId`, case-insensitive, ignores trailing slash/query params)
   - `formatExamSlug(examId: string): string`
   - `buildExamUrl(examId: string): string`
   - `createExamConfig(exam: ExamDefinition, mode: 'official' | 'study' | 'custom', options?: { timeLimitMinutes?: number; count?: number; topic?: string }): ExamConfig`
   - `resolveRoute(pathname: string): { route: 'hub' | 'exam-detail' | 'analytics' | 'review'; examId?: string }`
2. Tier 1 (`apps/web/src/test/exam-navigation.test.ts`):
   Implement ≥15 deterministic unit tests covering slug parsing, slug formatting, URL construction, ExamConfig generation for all 3 modes, route resolution, edge cases (empty strings, undefined, special characters, case insensitivity, trailing slashes).
3. Tier 2 Components:
   - `apps/web/src/test/exam-card.test.tsx`: Refactor to assert clean card presentation:
     - Renders certification provider, badge, title, description, official count and time limit.
     - Asserts NO action buttons exist on card (`queryByTestId('start-official-exam-btn-...') === null`, etc.).
     - Clicking active card invokes `onSelectExam(exam)`.
     - Coming soon card renders "EM PREPARAÇÃO" badge and is not clickable.
   - `apps/web/src/test/exam-detail-screen.test.tsx`:
     - Implement ≥10 component tests verifying structured header, official domain breakdown with question counts and weights, 3 mode triggers (official, study, custom), return button invoking `onReturnHub()`, active session banner with resume and discard callbacks. Note: if `ExamDetailScreen.tsx` is being created or updated by M2, ensure tests adhere to the exact props contract in SCOPE.md / M2 specification.
4. Tier 3 Integration (`apps/web/src/test/dedicated-exam-integration.test.tsx`):
   - Implement ≥10 integration tests: active session detection, resume exam callback, discard session callback with confirm dialog, official simulation launch, study mode launch, custom mode configuration with domain and count filters, return-to-hub callback.
5. Tier 4 E2E Scenarios (`apps/web/src/test/exam-flow-navigation.test.tsx`):
   - Implement ≥5 realistic application scenarios exercising end-to-end user navigation, browser history popstate (Back/Forward), direct URL landing on `/simulados/:examId`, mode launch transitions.
6. Verify and document:
   - Run `npm run test --workspace=@zenith-cert/web`
   - Run `npm run build`
   - Document test counts, suite results, and build status in your report.md and handoff.md.
   - Send a completion message to parent when done.
