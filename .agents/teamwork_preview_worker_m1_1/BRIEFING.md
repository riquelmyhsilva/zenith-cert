# BRIEFING — 2026-09-11T23:54:00Z

## Mission
Refactor ExamCard and HubScreen for Milestone 1: clean clickable exam cards and grid presentation without action buttons, propagating onSelectExam.

## 🔒 My Identity
- Archetype: implementer
- Roles: implementer, qa, specialist
- Working directory: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m1_1
- Original parent: b3f6e1d7-3deb-4704-b58c-454c587664fd
- Milestone: Milestone 1 (M1: Hub Grid & Clean ExamCard)

## 🔒 Key Constraints
- Exclusive write files:
  - `apps/web/src/components/ui/ExamCard.tsx`
  - `apps/web/src/screens/HubScreen.tsx`
  - `apps/web/src/test/exam-card.test.tsx`
- Do not modify files outside ownership (e.g. `App.tsx` or `@zenith-cert/shared`).
- MANDATORY INTEGRITY WARNING: DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task.
- Clean ExamCard: remove direct action buttons (`start-official-exam-btn-*`, `start-study-exam-btn-*`, `customize-exam-btn-*`, `start-full-exam-btn-*`, `start-debug-exam-btn*`).
- Active card clickable: calls `onSelectExam(exam)` on click and keyboard (Enter/Space).
- Coming soon card non-clickable with `EM PREPARAÇÃO`.
- HubScreen: include `onSelectExam`, keep header, stats bar, review card, active session card intact. Preserve admin debug entry with `data-testid="start-debug-exam-btn"` when `isAdmin={true}` to prevent test regression.
- 100% tests passing (`npm run test --workspace=@zenith-cert/web`) and build passing (`npm run build`).

## Current Parent
- Conversation ID: b3f6e1d7-3deb-4704-b58c-454c587664fd
- Updated: not yet

## Task Summary
- **What to build**: Refactor `ExamCard.tsx` to clean clickable presentation and `HubScreen.tsx` to propagate `onSelectExam` and host admin debug banner, and update `exam-card.test.tsx`.
- **Success criteria**: 100% tests pass and build succeeds cleanly.
- **Interface contracts**: `/home/rx/Documents/zenith-cert/PROJECT.md` & `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md`
- **Code layout**: `apps/web/src/components/ui/ExamCard.tsx`, `apps/web/src/screens/HubScreen.tsx`, `apps/web/src/test/exam-card.test.tsx`

## Key Decisions Made
- ExamCard will be button-free, with keyboard navigation (`Enter`/`Space`) and `onSelectExam(exam)`.
- HubScreen preserves all banners and exposes admin debug banner when `isAdmin={true}` with `data-testid="start-debug-exam-btn"`.

## Artifact Index
- `.agents/teamwork_preview_worker_m1_1/DISPATCH.md` — Assignment
- `.agents/teamwork_preview_worker_m1_1/progress.md` — Liveness heartbeat
- `.agents/teamwork_preview_worker_m1_1/handoff.md` — Final handoff report

## Change Tracker
- **Files modified**: None yet
- **Build status**: Untested
- **Pending issues**: None

## Quality Status
- **Build/test result**: Untested
- **Lint status**: 0 outstanding
- **Tests added/modified**: `exam-card.test.tsx` to be updated

## Loaded Skills
- None
