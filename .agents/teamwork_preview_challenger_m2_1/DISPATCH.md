# Task Assignment — Challenger 1 (Milestone 2)

## Mission
Empirically challenge and test `apps/web/src/screens/ExamDetailScreen.tsx` for mode configuration triggering, return navigation, and active session actions.

## Mandatory Reading
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`

## Objectives
1. Run empirical verification scripts or vitest assertions on `ExamDetailScreen`:
   - Click `return-to-hub-btn` -> verify `onReturnHub` called.
   - Click `start-official-mode-btn` -> verify `onStartExam` called with `{ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, count: exam.officialConfig.questionCount, certification: exam.id }`.
   - Click `start-study-mode-btn` -> verify `onStartExam` called with `{ mode: 'study', timeLimitMinutes: 0, count: exam.officialConfig.questionCount, certification: exam.id }`.
   - Configure custom mode and click `start-custom-mode-btn` -> verify `onStartExam` payload.
   - Active session: click `resume-exam-btn` and `discard-session-btn` -> verify callbacks.
2. Confirm empirical results and declare verdict: `APPROVE` or `REJECT`.



## 2026-09-12T00:01:18Z
You are Challenger 1 for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_1`.
You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_1/DISPATCH.md`.

Your mission:
Empirically test `apps/web/src/screens/ExamDetailScreen.tsx`:
1. Verify return navigation button (`return-to-hub-btn`) triggers `onReturnHub`.
2. Verify all 3 modes trigger `onStartExam` with correct payloads:
   - Official: `{ mode: 'official', timeLimitMinutes, count, certification }`
   - Study: `{ mode: 'study', timeLimitMinutes: 0, count, certification }`
   - Custom: configured topic/count/mode.
3. Verify active session alert actions (`resume-exam-btn` and `discard-session-btn`) trigger callbacks.
4. Run tests and state explicit verdict: `APPROVE` or `REJECT`.

Write your full handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_challenger_m2_1/handoff.md`.
Notify parent via send_message when done.
