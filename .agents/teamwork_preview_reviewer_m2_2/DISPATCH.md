# Task Assignment — Reviewer 2 (Milestone 2)

## Mission
Conduct an independent adversarial review of `apps/web/src/screens/ExamDetailScreen.tsx` with emphasis on edge cases and resilience.

## Mandatory Reading
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`

## Review Objectives
1. **Edge Cases & Resilience**:
   - `questions` undefined or empty (`questions = []`).
   - `activeSession` is null, or belongs to another certification (`DP-900` when viewing `DP-700`).
   - Case sensitivity handling on `exam.id`.
   - `isAdmin` true vs false behavior.
   - `onStartDebugExam` presence / absence.
2. **Execution Modes Verification**:
   - Verify parameter payloads sent to `onStartExam` for official, study, and custom modes.
3. **Build & Tests**: Run `npm run build` and `npm run test --workspace=@zenith-cert/web`.
4. **Verdict**: Provide an explicit verdict: `APPROVE` or `REQUEST_CHANGES`.

Write your full report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_reviewer_m2_2/handoff.md` and notify parent.

## 2026-09-12T00:01:18Z
You are Reviewer 2 for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_reviewer_m2_2`.
You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_reviewer_m2_2/DISPATCH.md`.

Your mission:
Perform independent adversarial review of `apps/web/src/screens/ExamDetailScreen.tsx`:
1. Check edge cases (empty questions array, active session certification mismatch, admin vs non-admin, case-insensitivity of exam IDs).
2. Check payload parameters passed to `onStartExam` for all 3 modes.
3. Run verification commands: `npm run build` and `npm run test --workspace=@zenith-cert/web`.
4. State explicit verdict: `APPROVE` or `REQUEST_CHANGES`.

Write your full handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_reviewer_m2_2/handoff.md`.
Notify parent via send_message when done.
