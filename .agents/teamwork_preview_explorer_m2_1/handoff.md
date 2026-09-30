# Handoff Report: Milestone 2 — Shared Types & ExamDetailScreen Contract Investigation

- **Agent**: Explorer 1 (`teamwork_preview_explorer_m2_1`)
- **Working Directory**: `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_1`
- **Milestone**: M2 (Dedicated Exam Detail & Mode Setup Screen)
- **Target Component**: `apps/web/src/screens/ExamDetailScreen.tsx`
- **Status**: COMPLETE

---

## 1. Observation

Direct code observations from inspecting `packages/shared/src/`, `apps/web/src/`, and related configurations:

### 1.1 Shared Exam Registry & Types (`packages/shared/src/exam-registry.ts`)
- **`ExamTopicDefinition`** (lines 1–6):
  ```typescript
  export interface ExamTopicDefinition {
    id: string;
    label: string;
    matchPatterns: string[];
    officialWeight: number; // e.g., 0.33 for 33%
  }
  ```
- **`ExamDefinition`** (lines 8–20):
  ```typescript
  export interface ExamDefinition {
    id: string;
    provider: string;
    title: string;
    description: string;
    status: 'active' | 'coming_soon';
    badge: string;
    officialConfig: {
      questionCount: number;
      timeLimitMinutes: number;
    };
    topics: ExamTopicDefinition[];
  }
  ```
- **`ExamTopicCounts`** (lines 22–25):
  ```typescript
  export interface ExamTopicCounts {
    total: number;
    byTopic: Record<string, number>; // key: topic.id -> count
  }
  ```
- **`computeExamTopicCounts`** (lines 215–239):
  ```typescript
  export function computeExamTopicCounts(
    questions: Array<{ topic?: string; certification?: string }>,
    exam: ExamDefinition
  ): ExamTopicCounts {
    const filtered = questions.filter(
      (q) => (q.certification || '').trim().toUpperCase() === exam.id.toUpperCase()
    );

    const byTopic: Record<string, number> = {};
    exam.topics.forEach((t) => {
      byTopic[t.id] = 0;
    });

    filtered.forEach((q) => {
      const matchedTopic = exam.topics.find((t) => matchQuestionTopic(q.topic, t));
      if (matchedTopic) {
        byTopic[matchedTopic.id] = (byTopic[matchedTopic.id] || 0) + 1;
      }
    });

    return {
      total: filtered.length,
      byTopic,
    };
  }
  ```
- **Helper Functions in `exam-registry.ts`**:
  - `getExamDefinition(id?: string | null): ExamDefinition | undefined` (lines 185–189): Case-insensitive lookup.
  - `getActiveExams(): ExamDefinition[]` (lines 194–196): Filters `status === 'active'`.
  - `matchQuestionTopic(questionTopic?: string | null, topicDef?: ExamTopicDefinition | null): boolean` (lines 201–210): Matches exact ID, label, or substring pattern match against `matchPatterns`.

### 1.2 Official Certification Registry (`EXAMS_REGISTRY` in `exam-registry.ts`)
| Exam ID | Provider | Title | Status | Official Questions | Time Limit | Topics Count | Weights Total |
|---|---|---|---|---|---|---|---|
| `DP-900` | `MICROSOFT AZURE` | Azure Data Fundamentals | `active` | 40 | 60 min | 4 | 1.00 (33%, 23%, 22%, 22%) |
| `DP-700` | `MICROSOFT FABRIC` | Fabric Data Engineer Associate | `active` | 45 | 90 min | 4 | 1.00 (40%, 30%, 20%, 10%) |
| `DP-600` | `MICROSOFT FABRIC` | Fabric Analytics Engineer Associate | `active` | 45 | 90 min | 4 | 1.00 (45%, 30%, 15%, 10%) |
| `AZ-900` | `MICROSOFT AZURE` | Azure Fundamentals | `coming_soon` | 40 | 60 min | 0 | - |
| `AI-900` | `MICROSOFT AZURE` | Azure AI Fundamentals | `coming_soon` | 40 | 60 min | 0 | - |

- Detailed Topics for Active Exams:
  - **DP-700**:
    1. `ingest-and-transform` ("Ingest and transform data"): weight `0.40` (40%)
    2. `monitor-and-optimize` ("Monitor and optimize data analytics solutions"): weight `0.30` (30%)
    3. `security-and-governance` ("Design and implement data security and governance"): weight `0.20` (20%)
    4. `analytics-architecture` ("Design and implement a data analytics architecture"): weight `0.10` (10%)
  - **DP-600**:
    1. `prepare-and-serve` ("Prepare and serve data"): weight `0.45` (45%)
    2. `semantic-models` ("Implement and manage semantic models"): weight `0.30` (30%)
    3. `plan-and-implement` ("Plan, implement, and manage a solution for data analytics"): weight `0.15` (15%)
    4. `explore-and-analyze` ("Explore and analyze data"): weight `0.10` (10%)
  - **DP-900**:
    1. `relational data` ("Relational Data on Azure"): weight `0.33` (33%)
    2. `analytics workloads` ("Analytics Workloads on Azure"): weight `0.23` (23%)
    3. `non-relational data` ("Non-Relational Data on Azure"): weight `0.22` (22%)
    4. `core data concepts` ("Core Data Concepts"): weight `0.22` (22%)

### 1.3 `ExamConfig` & `Question` Schemas (`packages/shared/src/question-schemas.ts`)
- **`ExamConfig`** (lines 291–298):
  ```typescript
  export interface ExamConfig {
    mode: "official" | "study" | "full";
    timeLimitMinutes: number;
    certification?: string;
    topic?: string | null;
    count?: number;
    isDebugMode?: boolean;
  }
  ```
- **`Question`** (line 187):
  ```typescript
  export type Question = z.infer<typeof questionSchema>;
  ```
  Discriminated union of:
  - `SingleChoiceQuestion` (`questionType: "single_choice"`)
  - `MultipleChoiceQuestion` (`questionType: "multiple_choice"`)
  - `DropdownQuestion` (`questionType: "dropdown"`)
  - `YesNoGridQuestion` (`questionType: "yes_no_grid"`)
  - `DragDropQuestion` (`questionType: "drag_and_drop"`)
  Every `Question` variant extends `baseSchema` (lines 6–24) and includes `certification: string` and `topic: string`.

### 1.4 `ActiveExamSession` (`apps/web/src/lib/sessionStorage.ts`)
- **Location**: Defined in `apps/web/src/lib/sessionStorage.ts` (lines 7–21), **not** in `@zenith-cert/shared`.
  ```typescript
  export interface ActiveExamSession {
    attemptId?: string;
    questions: Question[];
    fullQuestions: Question[];
    config: ExamConfig;
    currentIndex: number;
    userAnswers: UserAnswersMap;
    flaggedIndices: number[];
    checkedIndices: number[];
    navigatedIndices?: number[];
    timeSpent: number;
    timeRemaining: number;
    savedAt: number;
    isDebugMode?: boolean;
  }
  ```
- Imported in `apps/web` screens via:
  ```typescript
  import type { ActiveExamSession } from '../lib/sessionStorage';
  ```

### 1.5 Package Resolution & Module Exports
- `packages/shared/src/index.ts` re-exports all members from:
  - `./question-schemas.js` (`ExamConfig`, `Question`, `UserAnswersMap`, etc.)
  - `./grading.js` (`evaluateQuestionAnswer`, `PASSING_SCORE_PERCENTAGE = 0.70`, etc.)
  - `./analytics.js` (`computeExamAnalytics`, etc.)
  - `./feedback-schemas.js` (`feedbackSchema`, etc.)
  - `./exam-registry.js` (`EXAMS_REGISTRY`, `getExamDefinition`, `getActiveExams`, `computeExamTopicCounts`, `matchQuestionTopic`, `ExamDefinition`, `ExamTopicDefinition`, `ExamTopicCounts`)
- `apps/web/package.json` specifies `"@zenith-cert/shared": "*"`.
- `apps/web/tsconfig.json` paths mapping:
  `"@zenith-cert/shared": ["../../packages/shared/src/index.ts"]`
- `apps/web/vite.config.ts` alias mapping:
  `'@zenith-cert/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts')`

---

## 2. Logic Chain

1. **Source of Truth for Exam Definitions**:
   - `ExamDefinition` in `packages/shared/src/exam-registry.ts` holds official certification metadata (`id`, `provider`, `title`, `description`, `badge`, `officialConfig`, `topics`).
   - Any screen presenting exam details must directly take `exam: ExamDefinition` as its primary data model.

2. **Official Exam Config Fields**:
   - `exam.officialConfig` contains strictly two properties:
     - `questionCount: number` (40 for DP-900, 45 for DP-700 and DP-600)
     - `timeLimitMinutes: number` (60 for DP-900, 90 for DP-700 and DP-600)
   - `passingScore` is **not** present in `officialConfig`.
   - In Microsoft certifications and Zenith Cert grading (`packages/shared/src/grading.ts`), passing score is standardized at 70% (700 / 1000). If displayed in UI, it should be presented as standard 700 (70%) or omitted from dynamic config inspection.

3. **Question Topic Counts Mechanics**:
   - The UI must show both the official exam target count and the live available question count.
   - Calling `computeExamTopicCounts(questions ?? [], exam)` returns `{ total: number, byTopic: Record<string, number> }`.
   - The function automatically handles case-insensitivity, matches topics via pattern recognition (`matchPatterns`), and initializes 0 counts for every topic defined in `exam.topics`.
   - Therefore, `byTopic[topic.id] ?? 0` is guaranteed to be safe and numeric without risk of `undefined` or `NaN`.

4. **Execution Modes Mapping to `ExamConfig`**:
   `ExamConfig` requires `{ mode: 'official' | 'study' | 'full', timeLimitMinutes: number, certification?: string, topic?: string | null, count?: number }`:
   - **Modo Simulado Oficial**:
     - `mode: 'official'`
     - `timeLimitMinutes: exam.officialConfig.timeLimitMinutes`
     - `count: exam.officialConfig.questionCount`
     - `certification: exam.id`
     - `topic: null` (or omitted)
   - **Modo Prática / Estudo**:
     - `mode: 'study'`
     - `timeLimitMinutes: 0` (no time limit)
     - `count: exam.officialConfig.questionCount` (or custom)
     - `certification: exam.id`
     - `topic: null` (or omitted)
   - **Modo Personalizado**:
     - `mode: 'study' | 'official'` (user selectable, default study or official)
     - `timeLimitMinutes`: `0` if study, or proportional/custom if official
     - `topic`: `selectedTopic === 'all' ? null : selectedTopic`
     - `count`: parsed integer from selector (e.g., 15, 30, standard, or total available)
     - `certification: exam.id`

5. **Active Session Detection & Actions**:
   - Active session condition:
     ```typescript
     const hasActiveSessionForExam = Boolean(
       activeSession &&
       activeSession.config?.certification?.trim().toUpperCase() === exam.id.trim().toUpperCase()
     );
     ```
   - When true:
     - Prominently displays: answered questions vs total (`Object.keys(activeSession.userAnswers || {}).length` / `activeSession.questions.length`), progress bar %, time spent (`activeSession.timeSpent`), and flagged count (`activeSession.flaggedIndices?.length || 0`).
     - "Retomar Simulado Pausado" button triggers `onResumeExam()`.
     - "Descartar sessão" button triggers `onDiscardSession()`.

6. **Component Interface Contract for `ExamDetailScreen.tsx`**:
   To satisfy `PROJECT.md` and `SCOPE.md`, the component must expose:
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

---

## 3. Caveats

1. **`ActiveExamSession` Location**:
   - `ActiveExamSession` is defined in `apps/web/src/lib/sessionStorage.ts`, **not** in `@zenith-cert/shared`. Do NOT attempt to import it from `@zenith-cert/shared`.
2. **`passingScore` in `officialConfig`**:
   - `ExamDefinition.officialConfig` contains only `questionCount` and `timeLimitMinutes`. Do NOT write code that expects `exam.officialConfig.passingScore` to exist.
3. **`questions` Prop May Be Empty or Undefined**:
   - When the user directly accesses the route `/simulados/dp-700` before all questions are loaded in memory, `questions` may be `undefined` or `[]`.
   - `computeExamTopicCounts` safely handles empty arrays, but default fallback `questions = []` should be provided in `ExamDetailScreen`.
4. **Custom Mode Topic Value**:
   - When the user selects "Todos os tópicos" in Modo Personalizado, the `topic` field in `ExamConfig` should be `null` or `undefined`, NOT the string `'all'`. This ensures backend and filtering logic in `generateExamSet` properly samples questions across all domains.

---

## 4. Conclusion

1. All required data models (`ExamDefinition`, `ExamTopicDefinition`, `ExamConfig`, `Question`) and utility functions (`computeExamTopicCounts`, `getExamDefinition`) are already implemented and exported by `@zenith-cert/shared`.
2. `ActiveExamSession` is available from `apps/web/src/lib/sessionStorage.ts`.
3. `ExamDetailScreen.tsx` can be cleanly and type-safely implemented with zero breaking changes or schema modifications.

### Recommended Implementation Blueprint for `ExamDetailScreen.tsx`:

```typescript
import React, { useState, useMemo } from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';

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

Key UI Elements & Data-TestIDs:
- `data-testid="return-to-hub-btn"`: Triggers `onReturnHub()`.
- `data-testid="start-official-mode-btn"`: Starts official mode with `exam.officialConfig.questionCount` and `timeLimitMinutes`.
- `data-testid="start-study-mode-btn"`: Starts study mode with `timeLimitMinutes: 0`.
- `data-testid="start-custom-mode-btn"`: Starts customized session with chosen topic and question count.
- `data-testid="resumption-card"`, `data-testid="resume-exam-btn"`, `data-testid="discard-session-btn"`: Rendered when matching active session exists.
- `data-testid="start-debug-exam-btn"`: Rendered when `isAdmin` is true.

---

## 5. Verification Method

To independently verify these observations and conclusions:

1. **Verify Full Monorepo Build**:
   ```bash
   npm run build
   ```
   *Verified Result*: Exited with code 0. `@zenith-cert/shared`, `@zenith-cert/web`, and `@zenith-cert/functions` all built cleanly without errors.

2. **Verify Shared Module Export & Types**:
   ```bash
   npm run build --workspace=@zenith-cert/shared
   ```
   *Verified Result*: `tsc` compiled cleanly.

3. **Run Existing Registry & Dynamic Counting Tests**:
   ```bash
   npm run test --workspace=@zenith-cert/web -- src/test/exam-registry.test.ts
   ```
   *Verified Result*: 6/6 tests passed.

4. **Inspect Source Files Directly**:
   - `packages/shared/src/exam-registry.ts`: lines 1–240 (ExamDefinition, EXAMS_REGISTRY, computeExamTopicCounts).
   - `packages/shared/src/question-schemas.ts`: lines 291–298 (ExamConfig).
   - `apps/web/src/lib/sessionStorage.ts`: lines 7–21 (ActiveExamSession).

