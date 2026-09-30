# Task Assignment — Forensic Auditor (Milestone 2)

## Mission
Perform an independent forensic integrity audit on the changes made for Milestone 2 (`apps/web/src/screens/ExamDetailScreen.tsx`).

## Mandatory Reading
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`

## Audit Focus
1. **Authenticity Check**:
   - Verify `apps/web/src/screens/ExamDetailScreen.tsx` implements genuine logic and state handling.
   - Verify NO hardcoded test results, fake pass triggers, or mock shortcuts designed to trick test runners.
   - Verify topics computation uses genuine `computeExamTopicCounts` from `@zenith-cert/shared`.
   - Verify active session handling genuinely checks `activeSession.config?.certification` and displays real metrics.
   - Verify execution modes genuinely call `onStartExam` with dynamically constructed configuration objects.
2. **Build and Test Verification**:
   - Run `npm run build` and `npm run test --workspace=@zenith-cert/web`.
3. **Verdict**:
   - Issue explicit binary verdict: `CLEAN` or `INTEGRITY VIOLATION`.

Write report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_auditor_m2/handoff.md` and notify parent.

## 2026-09-12T00:01:18Z
You are the Forensic Integrity Auditor for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_auditor_m2`.
You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_auditor_m2/DISPATCH.md`.

Your mission:
Conduct a strict, independent forensic integrity audit on `apps/web/src/screens/ExamDetailScreen.tsx`:
1. Authenticity check: Ensure genuine implementation without shortcuts, hardcoded test strings, or dummy facades.
2. Verify dynamic calculations using `@zenith-cert/shared` methods.
3. Verify genuine state management and event propagation.
4. Run `npm run build` and `npm run test --workspace=@zenith-cert/web`.
5. State explicit binary verdict: `CLEAN` or `INTEGRITY VIOLATION`.

Write your full handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_auditor_m2/handoff.md`.
Notify parent via send_message when done.
