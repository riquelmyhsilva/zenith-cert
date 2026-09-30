# Task Assignment — Explorer 1 (M2)

## Mission
Investigate shared types, exam definitions, schemas, and helper functions relevant to Milestone 2 (ExamDetailScreen).

## Input Files
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`

## Objectives
1. Inspect `packages/shared/src/` (`exam-definitions.ts`, `types.ts`, `schema.ts`, etc.) for:
   - `ExamDefinition`, `ExamConfig`, `Question`, `ActiveExamSession`
   - `computeExamTopicCounts` function and its signature/return value
   - Official exam config fields (e.g., `officialConfig.questionCount`, `officialConfig.timeLimitMinutes`, `officialConfig.passingScore`)
   - Official topics structure, weights, labels, and IDs
2. Verify how `@zenith-cert/shared` is imported and used in `apps/web`.
3. Provide recommendations for type-safe consumption in `apps/web/src/screens/ExamDetailScreen.tsx`.

## Output
Write your findings and recommendations to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_1/handoff.md`.
