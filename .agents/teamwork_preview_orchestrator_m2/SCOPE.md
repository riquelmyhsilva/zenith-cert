# Scope: Milestone 2 — Dedicated Exam Detail & Mode Setup Screen (R3, R2, R4)

## Mission
Implement `ExamDetailScreen.tsx` (`apps/web/src/screens/ExamDetailScreen.tsx`) providing the structured view of the selected certification with official domains, question counts, estimated time, and execution mode configuration (Oficial, Prática/Estudo, Personalizado), plus active session alerts and return navigation.

## Reference Documents
- `/home/rx/Documents/zenith-cert/ORIGINAL_REQUEST.md` (Read first)
- `/home/rx/Documents/zenith-cert/PROJECT.md`
- `/home/rx/Documents/zenith-cert/TEST_INFRA.md`

## Code Layout Ownership
- `apps/web/src/screens/ExamDetailScreen.tsx`

## Requirements & Acceptance Criteria
1. Interface Contract:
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
2. Layout & Features:
   - Navigation: Top bar with "← Voltar para Simulados" button (`data-testid="return-to-hub-btn"`), calling `onReturnHub()`.
   - Hero Header: Provider uppercase, badge pill, title, detailed description.
   - Metadata ribbon: Official question count (`exam.officialConfig.questionCount`), duration (`exam.officialConfig.timeLimitMinutes`), and dynamic available questions count (`computeExamTopicCounts`).
   - Official Topics & Domains: List each topic with label, official weight percentage (e.g. `40%`), and available questions count (`byTopic[id]`).
   - Execution Modes:
     1. **Modo Simulado Oficial**: button `data-testid="start-official-mode-btn"`, triggers `onStartExam({ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, count: exam.officialConfig.questionCount, certification: exam.id })`.
     2. **Modo Prática / Estudo**: button `data-testid="start-study-mode-btn"`, triggers `onStartExam({ mode: 'study', timeLimitMinutes: 0, count: exam.officialConfig.questionCount, certification: exam.id })`.
     3. **Modo Personalizado**: button `data-testid="start-custom-mode-btn"`, allows selecting domain (all or specific topic) and question count (15, 30, standard, all), triggers `onStartExam({ mode: 'study' | 'official', timeLimitMinutes, topic, count, certification: exam.id })`.
     4. (Optional Admin): If `isAdmin`, provide debug exam trigger (`data-testid="start-debug-exam-btn"`).
   - Active Session Alert (R4):
     If `activeSession && activeSession.config.certification?.toUpperCase() === exam.id.toUpperCase()`:
     - Render prominent banner with answered count, total count, progress bar, time spent, flagged count.
     - "Retomar Simulado Pausado" button (`data-testid="resume-exam-btn"`), calls `onResumeExam()`.
     - "Descartar sessão" button (`data-testid="discard-session-btn"`), calls `onDiscardSession()`.
3. Verification:
   - Ensure `@zenith-cert/web` builds cleanly (`npm run build`).

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work.
