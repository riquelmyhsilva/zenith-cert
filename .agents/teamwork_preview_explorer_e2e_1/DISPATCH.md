## 2026-09-11T23:47:28Z

You are Explorer 1 for the E2E Testing Track of Zenith Cert.
Your working directory is: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_1

Read the mandatory files:
1. /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md
2. /home/rx/Documents/zenith-cert/PROJECT.md
3. /home/rx/Documents/zenith-cert/TEST_INFRA.md
4. /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_e2e/SCOPE.md

Your task:
- Deeply investigate Tier 1 (Unit/Helpers) and Tier 2 (Components) test requirements.
- Inspect the codebase to understand existing test conventions:
  - apps/web/src/test/setup.ts
  - apps/web/src/test/exam-card.test.tsx
  - apps/web/src/components/ui/ExamCard.tsx
  - apps/web/src/screens/ExamDetailScreen.tsx
  - apps/web/src/screens/HubScreen.tsx
  - packages/shared/src/exam-definitions.ts
- Identify exact requirements and test case specifications for:
  1. apps/web/src/test/exam-navigation.test.ts (Tier 1: URL slug parsing, case-insensitivity, parameter parsing, ExamConfig construction, edge cases like unknown exam, trailing slashes, empty slugs)
  2. apps/web/src/test/exam-card.test.tsx (Tier 2: clean card presentation without action buttons, badges, provider, active vs coming soon status, click callback)
  3. apps/web/src/test/exam-detail-screen.test.tsx (Tier 2: structured header, official domain breakdown with question counts/weights, 3 modes selection, return button)
- Specify the exact test cases to satisfy Tier 1 and Tier 2 coverage requirements.
- Note: DO NOT write production code or create test files directly. You are a read-only explorer.
- Write your full findings to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_1/report.md and write a handoff summary to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_1/handoff.md.
- Send a completion message to parent when finished.
