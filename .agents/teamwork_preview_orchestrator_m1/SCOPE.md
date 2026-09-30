# Scope: Milestone 1 — Hub Grid & Clean ExamCard (R1)

## Mission
Refactor the Hub screen and ExamCard component to provide a clean, modern visual grid of certifications without immediate action buttons or modals on cards. Each active card must act as an interactive entry point calling `onSelectExam(exam)`.

## Reference Documents
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (Read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/TEST_INFRA.md`

## Code Layout Ownership
- `apps/web/src/components/ui/ExamCard.tsx`
- `apps/web/src/screens/HubScreen.tsx`

## Requirements & Acceptance Criteria
1. `ExamCard.tsx`:
   - Remove direct action buttons (`start-official-exam-btn`, `start-study-exam-btn`, `customize-exam-btn`, `start-full-exam-btn`, `start-debug-exam-btn`).
   - Display certification badge, provider, title, description, and status/metrics pills.
   - For active exams (`DP-900`, `DP-700`, `DP-600`): make the card clickable (`cursor-pointer`), trigger `onSelectExam(exam)` on click, with `data-testid={`exam-card-${exam.id.toLowerCase()}`}`.
   - For coming soon exams (`AZ-900`, `AI-900`): show "EM PREPARAÇÃO" badge, non-clickable.
2. `HubScreen.tsx`:
   - Update `HubScreenProps` to include `onSelectExam?: (exam: ExamDefinition) => void`.
   - Pass `onSelectExam` to active `ExamCard` components.
   - Keep existing header, stats, and review summary cards intact.
3. Verification:
   - Ensure `@zenith-cert/web` builds cleanly (`npm run build`).

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work.
