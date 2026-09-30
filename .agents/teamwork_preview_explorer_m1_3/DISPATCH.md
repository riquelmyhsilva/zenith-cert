# Dispatch: Explorer 3 (M1 - Test Suite & Verification Impact Investigation)

## Context
Milestone 1 of Zenith Cert refactoring: Hub Grid & Clean ExamCard.

## Instructions
1. Read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (mandatory).
2. Read `/home/rx/Documents/zenith-cert/PROJECT.md`.
3. Read `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md`.
4. Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_3`.
5. Investigate existing tests and build setup:
   - Check `apps/web/src/test/exam-card.test.tsx` and any other tests in `apps/web/src/test/` referencing `ExamCard` or `HubScreen`.
   - Identify what tests currently test `ExamCard` buttons, props, and behaviors.
   - Determine what tests need updating or adding to verify `onSelectExam`, removal of direct buttons, data-testids, active vs coming soon state, and ensuring `npm run build` succeeds without TypeScript compiler errors.
6. Write your complete findings and recommended test/verification plan to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_3/handoff.md`.
7. Send message to orchestrator when finished.
