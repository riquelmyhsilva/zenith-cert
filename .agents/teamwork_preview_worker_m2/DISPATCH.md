# Task Assignment — Worker (Milestone 2)

## Mission
Implement `apps/web/src/screens/ExamDetailScreen.tsx` with structured metadata, official domains with weights and counts, 3 execution modes (Oficial, Prática/Estudo, Personalizado), active session alert (resume/discard), and return button (`data-testid="return-to-hub-btn"`).

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Input Files
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (MANDATORY: read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_1/handoff.md` (Shared types & models)
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_2/handoff.md` (UI design & icons)
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3/handoff.md` (Specs & test IDs)

## Exclusive File Ownership
You exclusively own:
- `apps/web/src/screens/ExamDetailScreen.tsx`
Do NOT modify other files unless strictly necessary for type exports.

## Requirements & Implementation Specifications
1. **Interface Contract**:
   ```typescript
   export interface ExamDetailScreenProps {
     exam: ExamDefinition;
     questions?: Question[];
     activeSession?: ActiveExamSession | null;
     onResumeExam?: () => void;
     onDiscardSession?: () => void;
     onStartExam: (config: ExamConfig) => void;
     onReturnHub: () => void;
     isAdmin?: boolean;
     onStartDebugExam?: (questions: Question[], config: ExamConfig) => void;
   }
   ```
2. **Critical Constraint**:
   - `lucide-react` is NOT installed in this project! DO NOT import from `lucide-react`. Use inline `<svg>` elements matching Lucide specs (viewBox="0 0 24 24", stroke="currentColor", strokeWidth="2", fill="none", strokeLinecap="round", strokeLinejoin="round"). Helper SVG icons can be embedded directly in the file.
3. **UI Elements & Test IDs**:
   - Return button: `data-testid="return-to-hub-btn"`, calling `onReturnHub()`.
   - Top AppHeader with `currentTab="simulados"`.
   - Hero section: Provider uppercase, badge pill, exam title, description.
   - Metadata ribbon: Official question count, time limit minutes, total available questions from `computeExamTopicCounts(questions || [], exam).total`, minimum score (700/1000).
   - Official Topics/Domains breakdown: Iterate `exam.topics`, showing label, percentage (`${Math.round(topic.officialWeight * 100)}%`), available count (`byTopic[topic.id] ?? 0`), and visual weight bar.
   - 3 Execution Modes:
     - Modo Simulado Oficial: `data-testid="start-official-mode-btn"`, calls `onStartExam({ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, count: exam.officialConfig.questionCount, certification: exam.id })`.
     - Modo Prática / Estudo: `data-testid="start-study-mode-btn"`, calls `onStartExam({ mode: 'study', timeLimitMinutes: 0, count: exam.officialConfig.questionCount, certification: exam.id })`.
     - Modo Personalizado:
       - Topic select: `data-testid="custom-topic-select"`
       - Count select: `data-testid="custom-count-select"`
       - Mode select: `data-testid="custom-mode-select"`
       - Button: `data-testid="start-custom-mode-btn"`
       - Triggers `onStartExam({ mode: customMode, timeLimitMinutes: customMode === 'official' ? exam.officialConfig.timeLimitMinutes : 0, certification: exam.id, topic: customTopic === 'all' ? null : customTopic, count: parsedCount })`.
     - Admin Debug (if `isAdmin` and `onStartDebugExam` provided): `data-testid="start-debug-exam-btn"`.
   - Active Session Alert:
     - Visible only if `activeSession && activeSession.config?.certification?.toUpperCase() === exam.id.toUpperCase()`.
     - Container: `data-testid="resumption-card"`.
     - Text with `SESSÃO PAUSADA`, progress bar, answered/total count, time spent, flagged count.
     - Resume button: `data-testid="resume-exam-btn"`, calling `onResumeExam?.()`.
     - Discard button: `data-testid="discard-session-btn"`, calling `onDiscardSession?.()`.

4. **Verification**:
   - Run `npm run build` and ensure it passes with code 0.
   - Run `npm run test --workspace=@zenith-cert/web` and ensure all tests pass.

## Output
Write your handoff report with verification commands and outputs to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`.
Notify with send_message when done.

## 2026-09-11T23:53:00Z
You are the Worker for Milestone 2.
Your working directory is `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

You MUST read `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` first before starting work.
Also read `/home/rx/Documents/zenith-cert/PROJECT.md`, `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_orchestrator_m2/SCOPE.md`, and your task file `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/DISPATCH.md`.
Read the explorer findings in:
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_1/handoff.md` (types and models)
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_2/handoff.md` (UI design, styles, and inline SVGs)
- `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_3/handoff.md` (specifications and test IDs)

Your mission:
Implement `apps/web/src/screens/ExamDetailScreen.tsx` following all specifications:
1. Export `ExamDetailScreen` and `ExamDetailScreenProps`.
2. Notice: `lucide-react` is NOT installed! Use inline SVG icons.
3. Include return button (`data-testid="return-to-hub-btn"`), calling `onReturnHub()`.
4. Render Hero Header with provider, badge, title, and description.
5. Render Metadata Ribbon with question count, time limit, total available bank questions (`computeExamTopicCounts`), and minimum score.
6. Render Official Topics & Domains list with weights, dynamic counts, and proportional bars.
7. Render 3 Execution Modes:
   - Modo Oficial (`data-testid="start-official-mode-btn"`)
   - Modo Prática / Estudo (`data-testid="start-study-mode-btn"`)
   - Modo Personalizado (`data-testid="start-custom-mode-btn"`, `custom-topic-select`, `custom-count-select`, `custom-mode-select`)
   - Optional Admin Debug (`data-testid="start-debug-exam-btn"`)
8. Render Active Session Alert (`data-testid="resumption-card"`):
   - Only when `activeSession && activeSession.config?.certification?.toUpperCase() === exam.id.toUpperCase()`
   - With progress bar, answered/total count, time spent, flagged count, resume button (`data-testid="resume-exam-btn"`), discard button (`data-testid="discard-session-btn"`).
9. Run verification commands:
   - `npm run build`
   - `npm run test --workspace=@zenith-cert/web`
10. Write your handoff report to `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_worker_m2/handoff.md`.
11. Notify parent with send_message when complete.
