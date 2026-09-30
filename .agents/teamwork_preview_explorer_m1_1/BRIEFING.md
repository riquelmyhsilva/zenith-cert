# BRIEFING — 2026-09-11T23:50:00Z

## Mission
Investigate apps/web/src/components/ui/ExamCard.tsx in detail and produce structured handoff report with implementation recommendation for clean visual card refactoring.

## 🔒 My Identity
- Archetype: explorer
- Roles: investigator, synthesis
- Working directory: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m1_1
- Original parent: b3f6e1d7-3deb-4704-b58c-454c587664fd
- Milestone: M1: Hub Grid & Clean ExamCard

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Investigate ExamCard.tsx in detail: current implementation, props, buttons to remove, clean visual structure, click behavior calling onSelectExam(exam), testids, active vs coming soon status
- Write findings and implementation recommendation to handoff.md in own folder
- Notify orchestrator when done via send_message

## Current Parent
- Conversation ID: b3f6e1d7-3deb-4704-b58c-454c587664fd
- Updated: not yet

## Investigation State
- **Explored paths**:
  - `apps/web/src/components/ui/ExamCard.tsx`
  - `apps/web/src/screens/HubScreen.tsx`
  - `apps/web/src/test/exam-card.test.tsx`
  - `apps/web/src/test/admin-debug-exam.test.tsx`
  - `packages/shared/src/exam-registry.ts`
  - `apps/web/src/App.tsx`
- **Key findings**:
  - Identified all 5 action buttons to remove from `ExamCard.tsx` (`start-official-exam-btn`, `start-study-exam-btn`, `customize-exam-btn`, `start-full-exam-btn`, `start-debug-exam-btn`).
  - Formulated clean clickable card structure with accessibility (`role="button"`, `tabIndex={0}`, keyboard handlers), `data-testid="exam-card-${exam.id.toLowerCase()}"`, metadata pills (`${timeLimit} min`, `${questionCount}Q oficial`, `${exam.topics.length} domínios`), and CTA indicator.
  - Clarified coming-soon handling (`AZ-900`, `AI-900`) retaining non-clickable state and "EM PREPARAÇÃO" badge.
  - Uncovered downstream test dependency: `admin-debug-exam.test.tsx` tests `start-debug-exam-btn` in `HubScreen`; when removed from `ExamCard`, `HubScreen` should render an admin debug banner/button to keep admin test passing.
  - Baseline tests confirmed: 30 test files, 231 tests passing.
- **Unexplored areas**: None within M1 scope.

## Key Decisions Made
- Formulate complete replacement design for `ExamCard.tsx` with concrete before/after code snippets.
- Document exact modifications needed for `apps/web/src/test/exam-card.test.tsx` and `apps/web/src/screens/HubScreen.tsx`.

## Artifact Index
- handoff.md — Final investigation and implementation recommendation report
