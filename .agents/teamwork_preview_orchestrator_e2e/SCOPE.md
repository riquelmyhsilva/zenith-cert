# Scope: E2E Testing Track

## Mission
Design, implement, and verify the opaque-box test suite for Zenith Cert exam selection and presentation refactoring, covering Tiers 1-4 per `TEST_INFRA.md`. Upon completion, publish `TEST_READY.md` at the project root.

## Reference Documents
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (Read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/TEST_INFRA.md`

## Test Deliverables
1. **Tier 1 (Unit/Helpers)**: `apps/web/src/test/exam-navigation.test.ts`
   - URL slug parsing (`/simulados/:examId`), case-insensitivity, parameter parsing, `ExamConfig` construction.
2. **Tier 2 (Components)**:
   - `apps/web/src/test/exam-card.test.tsx`: Refactored to test clean presentation without action buttons, click navigation callback.
   - `apps/web/src/test/exam-detail-screen.test.tsx`: Component test for `ExamDetailScreen` (metadata, topics/weights, 3 modes, return button).
3. **Tier 3 (Integration)**: `apps/web/src/test/dedicated-exam-integration.test.tsx`
   - Active session detection, resumption alert, resume/discard callbacks, custom mode configuration.
4. **Tier 4 (E2E Scenarios)**: `apps/web/src/test/exam-flow-navigation.test.tsx`
   - Real-world flows: Hub -> Exam selection -> URL update -> Browser back (`popstate`) -> Hub, direct landing on `/simulados/dp-700`, mode start transition.

## Verification
- Run `npm run test --workspace=@zenith-cert/web` (all tests pass)
- Run `npm run build`
- Publish `/home/rx/Documents/zenith-cert/TEST_READY.md`
