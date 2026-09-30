# Dispatch: Explorer 2 (M1 - HubScreen Investigation)

## Context
Milestone 1 of Zenith Cert refactoring: Hub Grid & Clean ExamCard.

## Instructions
1. Read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (mandatory).
2. Read `/home/rx/Documents/zenith-cert/PROJECT.md`.
3. Read `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md`.
4. Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2`.
5. Investigate `apps/web/src/screens/HubScreen.tsx`:
   - Inspect current `HubScreenProps`, state, handlers, and rendering of `ExamCard`.
   - Determine how `onSelectExam?: (exam: ExamDefinition) => void` should be integrated into `HubScreenProps` and passed to `ExamCard`.
   - Check how other props (`onStartExam`, `onCustomizeExam`, etc.) are currently handled in `HubScreen`, and how to ensure backward compatibility or graceful transitions while preserving header, stats, and review summary cards.
6. Write your complete findings and recommended implementation plan to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2/handoff.md`.
7. Send message to orchestrator when finished.

## 2026-09-11T23:47:22Z
Read your assignment in /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2/DISPATCH.md.
Also read /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md, /home/rx/Documents/zenith-cert/PROJECT.md, and /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md.
Your working directory is /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2.
Investigate `apps/web/src/screens/HubScreen.tsx` in detail: current HubScreenProps, ExamCard usage, how onSelectExam should be added and passed down, and how to maintain header/stats/review summaries intact while updating ExamCard interactions.
Write your findings and implementation recommendation to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_2/handoff.md.
Notify orchestrator when done via send_message.
