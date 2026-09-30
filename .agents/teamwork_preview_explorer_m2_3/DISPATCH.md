# Task Assignment — Explorer 3 (M2)

## Mission
Investigate functional specifications, test requirements, interface contracts, active session handling, and mode triggering for Milestone 2 (`ExamDetailScreen.tsx`).

## Input Files
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/TEST_INFRA.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`

## Objectives
1. Review the interface contract and props required for `ExamDetailScreenProps`:
   - `exam`, `questions`, `activeSession`, `onResumeExam`, `onDiscardSession`, `onStartExam`, `onReturnHub`, `isAdmin`, `onStartDebugExam`.
2. Review required test IDs and triggers:
   - `data-testid="return-to-hub-btn"`
   - `data-testid="start-official-mode-btn"`
   - `data-testid="start-study-mode-btn"`
   - `data-testid="start-custom-mode-btn"`
   - `data-testid="resume-exam-btn"`
   - `data-testid="discard-session-btn"`
   - `data-testid="start-debug-exam-btn"` (if admin)
3. Check existing tests in `apps/web/src/test/` to understand how screens and modes are tested.
4. Detail the exact state, props, and parameter structures passed to `onStartExam(config)` for all 3 modes (Oficial, Prática, Personalizado).
5. Document active session alert UI requirements (progress bar, answered/total count, time spent, flagged count, resume & discard actions).

## Output
Write your findings and recommendations to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3/handoff.md`.

## 2026-09-11T23:47:18Z
You are Explorer 3 for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3`.
You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/TEST_INFRA.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3/DISPATCH.md`.

Your mission:
Investigate functional specifications, test requirements, interface contracts, active session handling, and mode triggering for Milestone 2 (`ExamDetailScreen.tsx`).
1. Review the interface contract and props required for `ExamDetailScreenProps`:
   - `exam`, `questions`, `activeSession`, `onResumeExam`, `onDiscardSession`, `onStartExam`, `onReturnHub`, `isAdmin`, `onStartDebugExam`.
2. Review required test IDs and triggers:
   - `data-testid="return-to-hub-btn"`
   - `data-testid="start-official-mode-btn"`
   - `data-testid="start-study-mode-btn"`
   - `data-testid="start-custom-mode-btn"`
   - `data-testid="resume-exam-btn"`
   - `data-testid="discard-session-btn"`
   - `data-testid="start-debug-exam-btn"` (if admin)
3. Check existing tests in `apps/web/src/test/` to understand how screens and modes are tested.
4. Detail the exact state, props, and parameter structures passed to `onStartExam(config)` for all 3 modes (Oficial, Prática, Personalizado).
5. Document active session alert UI requirements (progress bar, answered/total count, time spent, flagged count, resume & discard actions).

Write your full handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3/handoff.md`.
Update your `progress.md` as you work.
When complete, notify me with send_message.
