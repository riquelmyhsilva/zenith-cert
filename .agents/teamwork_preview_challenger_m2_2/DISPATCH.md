# Task Assignment — Challenger 2 (Milestone 2)

## Mission
Stress test and boundary challenge `apps/web/src/screens/ExamDetailScreen.tsx`.

## Mandatory Reading
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`

## Objectives
1. Verify boundary conditions:
   - Zero available questions in bank (`questions = []`).
   - Mismatched active session certification (`session.config.certification = 'AZ-900'` when screen is rendering `'DP-700'`).
   - Active session alert banner MUST NOT appear when certification does not match.
   - Topics with 0 questions in bank.
   - Extreme values or large descriptions.
2. Confirm empirical results and declare verdict: `APPROVE` or `REJECT`.


Write report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_2/handoff.md` and notify parent.

## 2026-09-12T00:01:18Z
You are Challenger 2 for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_2`.
You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_2/DISPATCH.md`.

Your mission:
Stress test and boundary challenge `apps/web/src/screens/ExamDetailScreen.tsx`:
1. Test with empty `questions = []`.
2. Test active session isolation: session for `DP-900` must NEVER show active session card when viewing `DP-700`.
3. Test topic breakdown weights, percentages, and labels.
4. Run tests and state explicit verdict: `APPROVE` or `REJECT`.

Write your full handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_2/handoff.md`.
Notify parent via send_message when done.

