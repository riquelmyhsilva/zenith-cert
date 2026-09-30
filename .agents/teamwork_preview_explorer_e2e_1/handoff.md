# Handoff Report: Tier 1 & Tier 2 E2E Test Suite Investigation

- **Author**: Explorer 1 (`teamwork_preview_explorer_e2e_1`)
- **Recipient**: Orchestrator / Implementers
- **Subject**: Investigation & Specification for Tier 1 (`exam-navigation.test.ts`) and Tier 2 (`exam-card.test.tsx`, `exam-detail-screen.test.tsx`)

---

## 1. Observation

1. **Current Test Baseline**:
   - Running `npm run test --workspace=@zenith-cert/web` yielded:
     ```
     Test Files  30 passed (30)
          Tests  231 passed (231)
     ```
   - Zero failing tests in the existing repository.

2. **ExamCard Component (`apps/web/src/components/ui/ExamCard.tsx`)**:
   - Lines 98-176 contain inline action buttons directly on the card:
     - `start-official-exam-btn-${exam.id.toLowerCase()}` (lines 101-113)
     - `start-study-exam-btn-${exam.id.toLowerCase()}` (lines 118-130)
     - `customize-exam-btn-${exam.id.toLowerCase()}` (lines 134-139)
     - `start-full-exam-btn-${exam.id.toLowerCase()}` (lines 143-154)
     - `start-debug-exam-btn` (lines 160-174)
   - Lines 9-16 define `ExamCardProps` accepting `onStartExam`, `onCustomize`, and `onOpenDebug`.

3. **Existing ExamCard Test (`apps/web/src/test/exam-card.test.tsx`)**:
   - Lines 54-83 explicitly query and click the old action buttons:
     - `screen.getByTestId('start-official-exam-btn-dp-700')`
     - `screen.getByTestId('start-study-exam-btn-dp-700')`
     - `screen.getByTestId('customize-exam-btn-dp-700')`
     - `screen.getByTestId('start-full-exam-btn-dp-700')`
   - This test directly conflicts with Requirement R1 from `ORIGINAL_REQUEST.md`.

4. **ExamDetailScreen**:
   - File `apps/web/src/screens/ExamDetailScreen.tsx` does not exist yet (`no such file or directory`).
   - File `apps/web/src/test/exam-detail-screen.test.tsx` does not exist yet (`no such file or directory`).

5. **Navigation Helpers**:
   - File `apps/web/src/test/exam-navigation.test.ts` does not exist yet (`no such file or directory`).
   - `apps/web/src/lib/` contains `api.ts`, `auth.ts`, `feedbackService.ts`, `firebase.ts`, `questionService.ts`, `reviewService.ts`, `sessionStorage.ts`. No dedicated navigation helper file exists yet.

6. **Exam Registry (`packages/shared/src/exam-registry.ts`)**:
   - Lines 27-180 define `EXAMS_REGISTRY` with active exams (`DP-900`, `DP-700`, `DP-600`) and coming-soon exams (`AZ-900`, `AI-900`).
   - Lines 185-189: `getExamDefinition(id?: string | null)` performs case-insensitive lookup via `.trim().toUpperCase()`.
   - Lines 215-239: `computeExamTopicCounts(questions, exam)` accurately calculates `{ total, byTopic }` mapping.

---

## 2. Logic Chain

1. **Premise 1 (R1 & Project Scope)**: `ORIGINAL_REQUEST.md` § R1 and `PROJECT.md` dictate that cards in Hub must NOT have action buttons or direct modals, but act as clickable cards invoking `onSelectExam`.
2. **Inference 1**: `ExamCard.tsx` must remove all five start/customize action buttons and replace them with a card-level click handler.
3. **Inference 2**: `apps/web/src/test/exam-card.test.tsx` must be rewritten to assert the absence of action buttons (`queryByTestId(...) === null`), verify the click callback `onSelectExam`, and confirm coming-soon cards are disabled/non-clickable.
4. **Premise 2 (R2 & Tier 1 Testing)**: `TEST_INFRA.md` and `SCOPE.md` mandate `apps/web/src/test/exam-navigation.test.ts` covering URL slug parsing (`/simulados/:examId`), case-insensitivity, trailing slashes, empty slugs, parameter parsing, and `ExamConfig` construction.
5. **Inference 3**: Creating `apps/web/src/lib/navigation.ts` with pure functions (`parseExamSlug`, `formatExamSlug`, `buildExamUrl`, `createExamConfig`, `resolveRoute`) allows 15 robust, deterministic Tier 1 unit tests to run in sub-millisecond execution without DOM overhead.
6. **Premise 3 (R3, R4 & Tier 2 Testing)**: `TEST_INFRA.md` requires `apps/web/src/test/exam-detail-screen.test.tsx` verifying structured header, official domain breakdown with weights and counts, 3 execution modes, return button, and active session alerts.
7. **Inference 4**: `ExamDetailScreen.tsx` must be specified with exact props (`exam`, `questions`, `activeSession`, `onResumeExam`, `onDiscardSession`, `onStartExam`, `onReturnHub`, `isAdmin`), and tested across 10 component test cases covering all interaction flows.

---

## 3. Caveats

1. **Implementation vs. Exploration Boundary**: As Explorer 1, no production code or test files were created or modified in `apps/web/` or `packages/shared/`. All findings, contracts, and specifications are cataloged in `report.md`.
2. **Integration & E2E Scope (Tiers 3 & 4)**: Integration tests (`dedicated-exam-integration.test.tsx`) and full E2E flow tests (`exam-flow-navigation.test.tsx`) belong to Explorer 2 / implementers and are not specified in detail here, though our test IDs and component contracts are intentionally designed to support them seamlessly.
3. **Routing Mechanism**: While `react-router-dom` is present in `apps/web/package.json`, the current app uses view state. Navigation helpers support both path parsing (`window.location.pathname`) and router props.

---

## 4. Conclusion

- Tier 1 test specification for `apps/web/src/test/exam-navigation.test.ts` is fully defined with 15 test cases (exceeding the ≥5 requirement).
- Tier 2 test specification for `apps/web/src/test/exam-card.test.tsx` is fully defined with 8 test cases (refactoring the obsolete tests).
- Tier 2 test specification for `apps/web/src/test/exam-detail-screen.test.tsx` is fully defined with 10 test cases (exceeding the ≥10 requirement for Tier 2 combined).
- All contracts, prop signatures, and `data-testid` selectors have been codified in `report.md` for immediate implementation.

---

## 5. Verification Method

1. **Review Specification**:
   - Inspect `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_1/report.md` for exact test cases, assertions, and contracts.
2. **Validate Existing Test Suite**:
   - Run command: `npm run test --workspace=@zenith-cert/web`
   - Invalidation condition: Any failure among the existing 231 tests indicates a regression.
3. **Validate Build Integrity**:
   - Run command: `npm run build`
   - Invalidation condition: TypeScript compilation errors in any workspace package.
