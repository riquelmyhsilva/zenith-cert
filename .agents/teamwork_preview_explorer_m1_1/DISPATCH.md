# Dispatch: Explorer 1 (M1 - ExamCard Investigation)

## Context
Milestone 1 of Zenith Cert refactoring: Hub Grid & Clean ExamCard.

## Instructions
1. Read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (mandatory).
2. Read `/home/rx/Documents/zenith-cert/PROJECT.md`.
3. Read `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md`.
4. Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1`.
5. Investigate `apps/web/src/components/ui/ExamCard.tsx`:
   - Inspect current props, state, direct action buttons (`start-official-exam-btn`, `start-study-exam-btn`, `customize-exam-btn`, `start-full-exam-btn`, `start-debug-exam-btn`), and layout.
   - Determine how to cleanly refactor `ExamCard` into an interactive visual card:
     - Remove direct start/customize buttons.
     - Present badge, provider, title, description, questions count / time pills.
     - For active certifications (`DP-900`, `DP-700`, `DP-600`), add click handler calling `onSelectExam(exam)`, `data-testid={`exam-card-${exam.id.toLowerCase()}`}`, and cursor pointer styling.
     - For coming soon certifications (`AZ-900`, `AI-900`), keep "EM PREPARAÇÃO" badge and non-clickable state.
6. Write your complete findings and recommended implementation plan to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1/handoff.md`.
7. Send message to orchestrator when finished.

## 2026-09-11T23:47:22Z
Read your assignment in /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1/DISPATCH.md.
Also read /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md, /home/rx/Documents/zenith-cert/PROJECT.md, and /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m1/SCOPE.md.
Your working directory is /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1.
Investigate `apps/web/src/components/ui/ExamCard.tsx` in detail: current implementation, props, buttons to remove, structure for clean visual card with clickable behavior calling onSelectExam(exam), testids, active vs coming soon status.
Write your findings and implementation recommendation to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1/handoff.md.
Notify orchestrator when done via send_message.
