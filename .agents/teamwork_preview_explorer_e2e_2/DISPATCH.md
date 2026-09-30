## 2026-09-11T23:47:28Z

You are Explorer 2 for the E2E Testing Track of Zenith Cert.
Your working directory is: /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2

Read the mandatory files:
1. /home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md
2. /home/rx/Documents/zenith-cert/PROJECT.md
3. /home/rx/Documents/zenith-cert/TEST_INFRA.md
4. /home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_e2e/SCOPE.md

Your task:
- Deeply investigate Tier 3 (Integration) and Tier 4 (E2E Real-World Scenarios) test requirements.
- Inspect the codebase to understand existing integration tests and routing patterns:
  - apps/web/src/App.tsx
  - apps/web/src/test/session-persistence-resume.test.tsx
  - apps/web/src/test/review-navigation-integration.test.tsx
  - apps/web/src/screens/ExamDetailScreen.tsx
  - apps/web/src/screens/HubScreen.tsx
  - apps/web/src/screens/ExamScreen.tsx
- Identify exact requirements and test case specifications for:
  1. apps/web/src/test/dedicated-exam-integration.test.tsx (Tier 3: active session alert display, resume exam action, discard session action, launching custom mode with custom question count and topic filter, passing correct ExamConfig)
  2. apps/web/src/test/exam-flow-navigation.test.tsx (Tier 4: end-to-end user navigation, direct landing on /simulados/:examId, popstate back/forward browser navigation, navigation from exam back to Hub, launch mode transition to ExamScreen)
- Specify how tests should interact with window.history, window.location, and React components under Vitest / jsdom.
- Note: DO NOT write production code or create test files directly. You are a read-only explorer.
- Write your full findings to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2/report.md and write a handoff summary to /home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_e2e_2/handoff.md.
- Send a completion message to parent when finished.
