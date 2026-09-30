# Investigation Report: Tier 1 & Tier 2 Testing Requirements

- **Track**: E2E Testing Track — Zenith Cert Exam Selection & Presentation Refactoring
- **Investigator**: Explorer 1 (Read-Only Investigation & Synthesis)
- **Target Files**:
  - `apps/web/src/test/exam-navigation.test.ts` (Tier 1: Unit/Helpers)
  - `apps/web/src/test/exam-card.test.tsx` (Tier 2: Component - Clean ExamCard)
  - `apps/web/src/test/exam-detail-screen.test.tsx` (Tier 2: Component - Dedicated Exam Detail Screen)
- **Status**: Completed Analysis & Concrete Specification

---

## 1. Executive Summary & Verification Baseline

This report establishes the complete specification for **Tier 1 (Unit/Helpers)** and **Tier 2 (Component)** tests covering the Zenith Cert exam selection and presentation refactoring.

### Current Test Suite Baseline
- Execution: `npm run test --workspace=@zenith-cert/web`
- Result: **30 test files passed (100%), 231 tests passed (100%), 0 failures**.
- Build: `npm run build` passing across monorepo packages (`@zenith-cert/shared`, `@zenith-cert/web`, `functions`).
- Target requirement: Maintain 100% pass rate for all 231 existing tests while introducing ≥5 Tier 1 tests and ≥10 Tier 2 tests (surpassing the minimum thresholds defined in `TEST_INFRA.md`).

### Traceability to Requirements
- **R1 (Grade Visual de Exames no Hub)**: Clean visual cards without direct action buttons or popups, displaying badge, provider, title, concise description, and status. Serves as a clickable entry point.
- **R2 (Navegação e Roteamento para Tela Dedicada)**: Direct URL parsing (`/simulados/:examId`), case-insensitivity, history support, and return navigation to Hub.
- **R3 (Tela Dedicada de Configuração do Simulado)**: Structured header, official domain breakdown with weights and question counts, and selection of 3 execution modes (Oficial, Prática/Estudo, Personalizado).
- **R4 (Suporte a Sessão Ativa)**: Resumption and discard options on the dedicated screen if an active/paused session exists for the selected exam.
- **R5 (Integridade e Testes Automatizados)**: Opaque-box, requirement-driven automated tests verifying regression-free execution.

---

## 2. Codebase Audit & Gap Analysis

### 2.1 `ExamCard.tsx` (`apps/web/src/components/ui/ExamCard.tsx`)
- **Current State**:
  - Contains direct action buttons inside each card:
    - `start-official-exam-btn-<exam>` ("Iniciar Modo Simulado Real")
    - `start-study-exam-btn-<exam>` ("Modo Prática (Feedback)")
    - `customize-exam-btn-<exam>` ("Personalizar")
    - `start-full-exam-btn-<exam>` ("Banco Completo")
    - `start-debug-exam-btn` (Admin)
  - Expects props `onStartExam`, `onCustomize`, `onOpenDebug`.
- **Target State per `PROJECT.md` & `ORIGINAL_REQUEST.md` § R1**:
  - Cards **must NOT** contain action buttons or start modals.
  - Card becomes a clean clickable card acting as an entry point.
  - Contract:
    ```typescript
    export interface ExamCardProps {
      exam: ExamDefinition;
      questions?: Question[];
      onSelectExam: (exam: ExamDefinition) => void;
    }
    ```
  - Clicking an active card invokes `onSelectExam(exam)`.
  - For `coming_soon` exams (AZ-900, AI-900), the card displays "EM PREPARAÇÃO", is visually subdued (opacity/disabled cursor), and clicking does NOT trigger `onSelectExam`.

### 2.2 `apps/web/src/test/exam-card.test.tsx`
- **Current State**:
  - Has 2 tests asserting the presence and clicks of the OLD buttons (`start-official-exam-btn-dp-700`, `start-study-exam-btn-dp-700`, `customize-exam-btn-dp-700`, `start-full-exam-btn-dp-700`).
- **Required Refactoring**:
  - Must be refactored to verify clean presentation without any start buttons, asserting that `onSelectExam` is called when clicking an active card, and that coming-soon cards remain non-interactive.

### 2.3 `ExamDetailScreen.tsx` (`apps/web/src/screens/ExamDetailScreen.tsx`)
- **Current State**:
  - **Does not exist yet**.
- **Required Implementation & Contract**:
  - Contract per `PROJECT.md`:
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
  - UI Elements:
    1. **Structured Header**: Provider, badge, title, detailed description, official question count, time limit.
    2. **Domain Breakdown**: Domain label, weight in %, count of available questions in repository.
    3. **Three Execution Modes**:
       - *Modo Simulado Oficial*: Timed, official question count, triggers `onStartExam({ mode: 'official', timeLimitMinutes, certification, count })`.
       - *Modo Prática / Estudo*: Untimed, instant feedback, triggers `onStartExam({ mode: 'study', timeLimitMinutes: 0, certification, count })`.
       - *Modo Personalizado*: Domain selector (all or specific topic) + question count, triggers `onStartExam({ mode: 'study' | 'custom', timeLimitMinutes: 0, certification, topic, count })`.
    4. **Return Button**: Intuitive button invoking `onReturnHub()`.
    5. **Active Session Alert**: If `activeSession` matches `exam.id`, shows resume (`onResumeExam`) and discard (`onDiscardSession`) buttons.
    6. **Admin Debug**: If `isAdmin` is true, allows launching debug session.

### 2.4 Navigation Helpers (`apps/web/src/lib/navigation.ts`)
- **Current State**:
  - Routing in `App.tsx` is basic state switching (`view: 'hub' | 'analytics' | 'review' | 'exam' | 'results'`).
  - No centralized helper module exists for parsing `/simulados/:examId`, formatting slugs, or creating `ExamConfig`.
- **Target Module**: `apps/web/src/lib/navigation.ts`
  - Needs functions for:
    - `parseExamSlug(pathname: string): string | null`
    - `formatExamSlug(examId: string): string`
    - `buildExamUrl(examId: string): string`
    - `resolveRoute(pathname: string): { view: string; examId?: string }`
    - `createExamConfig(exam: ExamDefinition, mode: 'official' | 'study' | 'custom', options?: { topic?: string | null; count?: number }): ExamConfig`
  - Tested in `apps/web/src/test/exam-navigation.test.ts`.

---

## 3. Tier 1 Test Specification: `apps/web/src/test/exam-navigation.test.ts`

### 3.1 Test Suite Objective
Validate all routing, slug parsing, case-insensitivity, parameter parsing, configuration construction, and edge cases in isolation (pure unit tests, fast, deterministic).

### 3.2 Detailed Test Cases (15 Test Cases)

| Test ID | Category | Description | Input / Condition | Expected Output / Assertion |
|---|---|---|---|---|
| **TC-T1-01** | Slug Parsing | Parses canonical lower-case slug for DP-700 | `parseExamSlug('/simulados/dp-700')` | Returns `'DP-700'` |
| **TC-T1-02** | Slug Parsing | Parses canonical lower-case slug for DP-600 | `parseExamSlug('/simulados/dp-600')` | Returns `'DP-600'` |
| **TC-T1-03** | Slug Parsing | Parses canonical lower-case slug for DP-900 | `parseExamSlug('/simulados/dp-900')` | Returns `'DP-900'` |
| **TC-T1-04** | Slug Parsing | Parses coming soon exam slugs (AZ-900, AI-900) | `parseExamSlug('/simulados/az-900')` | Returns `'AZ-900'` |
| **TC-T1-05** | Case-Insensitivity | Parses uppercase slug | `parseExamSlug('/simulados/DP-700')` | Returns `'DP-700'` |
| **TC-T1-06** | Case-Insensitivity | Parses mixed-case slug | `parseExamSlug('/simulados/Dp-700')` | Returns `'DP-700'` |
| **TC-T1-07** | Case-Insensitivity | Parses uppercase prefix | `parseExamSlug('/SIMULADOS/dp-700')` | Returns `'DP-700'` |
| **TC-T1-08** | Trailing Slashes | Handles single trailing slash | `parseExamSlug('/simulados/dp-700/')` | Returns `'DP-700'` |
| **TC-T1-09** | Trailing Slashes | Handles multiple trailing slashes | `parseExamSlug('/simulados/dp-700///')` | Returns `'DP-700'` |
| **TC-T1-10** | Edge Cases | Empty slug or base route | `parseExamSlug('/simulados')`, `parseExamSlug('/simulados/')` | Returns `null` |
| **TC-T1-11** | Edge Cases | Root path or other app tabs | `parseExamSlug('/')`, `parseExamSlug('/telemetria')`, `parseExamSlug('/revisao')` | Returns `null` |
| **TC-T1-12** | Edge Cases | Unknown/unregistered exam slug | `parseExamSlug('/simulados/unknown-exam-999')` | Returns `null` (or resolves `getExamDefinition` as undefined) |
| **TC-T1-13** | URL Generation | Builds canonical slug URL from exam ID | `buildExamUrl('DP-700')`, `buildExamUrl('dp-700')` | Returns `'/simulados/dp-700'` |
| **TC-T1-14** | Config Builder | Builds official mode `ExamConfig` | `createExamConfig(dp700, 'official')` | `{ mode: 'official', timeLimitMinutes: 90, certification: 'DP-700', count: 45 }` |
| **TC-T1-15** | Config Builder | Builds study & custom mode `ExamConfig` | `createExamConfig(dp700, 'study')`, `createExamConfig(dp700, 'custom', { topic: 'ingest-and-transform', count: 15 })` | Untimed (`timeLimitMinutes: 0`), matches selected topic and count |

---

## 4. Tier 2 Test Specification (Part 1): `apps/web/src/test/exam-card.test.tsx`

### 4.1 Test Suite Objective
Verify that `ExamCard` renders a clean visual presentation without action buttons, displays metadata, properly differentiates active from coming-soon status, and invokes `onSelectExam` when clicked.

### 4.2 Detailed Test Cases (8 Test Cases)

| Test ID | Feature | Description | Assertion / Verification |
|---|---|---|---|
| **TC-T2C-01** | F1: Clean Card Presentation | Renders active exam (DP-700) with badge, provider, title, concise description | Expect `DP-700`, `MICROSOFT FABRIC`, `Fabric Data Engineer Associate`, and description to be in document. |
| **TC-T2C-02** | F1: Absence of Buttons | Ensures NO immediate start buttons or customize buttons exist on the card | `queryByTestId('start-official-exam-btn-dp-700')` is null; `queryByTestId('start-study-exam-btn-dp-700')` is null; `queryByTestId('customize-exam-btn-dp-700')` is null; `queryByTestId('start-full-exam-btn-dp-700')` is null. |
| **TC-T2C-03** | F1: Click Navigation | Clicking active card invokes `onSelectExam(exam)` | Trigger `fireEvent.click` on `exam-card-dp-700`; expect `onSelectExam` called 1 time with `dp700` object. |
| **TC-T2C-04** | F1: Accessibility | Keyboard interaction (Enter / Space) triggers `onSelectExam` if element has button role | Pressing Enter/Space invokes `onSelectExam`. |
| **TC-T2C-05** | F2: Coming Soon Card | Renders coming-soon exam (AZ-900) with "EM PREPARAÇÃO" badge | Expect `Azure Fundamentals`, `AZ-900`, `MICROSOFT AZURE`, and `EM PREPARAÇÃO` to be in document. |
| **TC-T2C-06** | F2: Coming Soon Non-Clickable | Clicking coming-soon card does NOT trigger `onSelectExam` | Trigger `fireEvent.click` on `exam-card-az-900`; expect `onSelectExam` NOT called (`toHaveBeenCalledTimes(0)`). |
| **TC-T2C-07** | F1/F4: Topic Breakdown | Displays topic breakdown chips with dynamic question counts | When questions are passed, domain chips show correct counts for each topic. |
| **TC-T2C-08** | F1: Empty Questions Resiliency | Renders cleanly without errors when questions array is empty | Component renders without exceptions, displaying 0 counts. |

---

## 5. Tier 2 Test Specification (Part 2): `apps/web/src/test/exam-detail-screen.test.tsx`

### 5.1 Test Suite Objective
Verify the dedicated certification configuration screen (`ExamDetailScreen`), ensuring structured header presentation, domain/weight breakdown, selection of the 3 execution modes, return navigation, and active session handling.

### 5.2 Detailed Test Cases (10 Test Cases)

| Test ID | Feature | Description | Assertion / Verification |
|---|---|---|---|
| **TC-T2D-01** | F3: Header & Metadata | Renders certification title, provider, badge, detailed description, official question count, and time limit | Expect `Fabric Data Engineer Associate`, `MICROSOFT FABRIC`, `DP-700`, `45 questões`, and `90 minutos` in document. |
| **TC-T2D-02** | F4: Official Domains Breakdown | Renders all official domains with weights and dynamic question counts | Lists 4 topics for DP-700: "Ingest and transform data" (40%), "Monitor and optimize data analytics solutions" (30%), "Design and implement data security and governance" (20%), "Design and implement a data analytics architecture" (10%) with respective question counts. |
| **TC-T2D-03** | F5: Modo Simulado Oficial | Displays Official Mode card and starts exam with official timed config | Clicking `start-official-mode-btn` calls `onStartExam` with `{ mode: 'official', timeLimitMinutes: 90, certification: 'DP-700', count: 45 }`. |
| **TC-T2D-04** | F6: Modo Prática / Estudo | Displays Study Mode card and starts exam with untimed feedback config | Clicking `start-study-mode-btn` calls `onStartExam` with `{ mode: 'study', timeLimitMinutes: 0, certification: 'DP-700', count: 45 }`. |
| **TC-T2D-05** | F7: Modo Personalizado | Displays Custom Mode controls and launches with custom domain and count | Changing topic dropdown to `'ingest-and-transform'` and count to `15`, then clicking `start-custom-mode-btn`, calls `onStartExam` with `{ mode: 'study', timeLimitMinutes: 0, certification: 'DP-700', topic: 'ingest-and-transform', count: 15 }`. |
| **TC-T2D-06** | F8: Return to Hub | Renders intuitive back button to return to Hub | Clicking `return-to-hub-btn` calls `onReturnHub` 1 time. |
| **TC-T2D-07** | F11: Active Session Alert | Displays active/paused session banner when matching session exists | When `activeSession` has `certification: 'DP-700'`, alert displays time spent, questions answered, and progress. |
| **TC-T2D-08** | F11: Resume Active Session | Clicking "Retomar Simulado" invokes `onResumeExam` | Trigger click on `resume-exam-btn`; expect `onResumeExam` called 1 time. |
| **TC-T2D-09** | F11: Discard Active Session | Clicking "Descartar sessão" invokes `onDiscardSession` | Trigger click on `discard-session-btn`; expect `onDiscardSession` called 1 time. |
| **TC-T2D-10** | F11: Session Isolation | Does NOT display resumption alert if active session is for a different exam | If `activeSession` is for `'DP-900'` and screen is showing `'DP-700'`, alert is NOT displayed (`queryByTestId('resumption-card')` is null). |

---

## 6. Test IDs and UI Contract Reference Table

| Component | Element | Suggested `data-testid` |
|---|---|---|
| `ExamCard` | Card container (Active) | `exam-card-<examId>` (e.g. `exam-card-dp-700`) |
| `ExamCard` | Card container (Coming Soon) | `exam-card-<examId>` (e.g. `exam-card-az-900`) |
| `ExamCard` | Status Badge | `exam-status-<examId>` |
| `ExamDetailScreen` | Screen container | `exam-detail-screen` |
| `ExamDetailScreen` | Return button | `return-to-hub-btn` |
| `ExamDetailScreen` | Header badge | `exam-detail-badge` |
| `ExamDetailScreen` | Domain list container | `exam-domains-breakdown` |
| `ExamDetailScreen` | Domain item | `domain-item-<topicId>` |
| `ExamDetailScreen` | Start Official Mode button | `start-official-mode-btn` |
| `ExamDetailScreen` | Start Study Mode button | `start-study-mode-btn` |
| `ExamDetailScreen` | Start Custom Mode button | `start-custom-mode-btn` |
| `ExamDetailScreen` | Custom Topic selector | `custom-topic-select` |
| `ExamDetailScreen` | Custom Question Count selector | `custom-count-select` |
| `ExamDetailScreen` | Resumption card | `resumption-card` |
| `ExamDetailScreen` | Resume button | `resume-exam-btn` |
| `ExamDetailScreen` | Discard session button | `discard-session-btn` |

---

## 7. Recommended Implementation Sequence for Implementers

1. **Implement `apps/web/src/lib/navigation.ts`**:
   - Provide helper functions: `parseExamSlug`, `buildExamUrl`, `resolveRoute`, `createExamConfig`.
2. **Implement `apps/web/src/test/exam-navigation.test.ts`**:
   - Verify all 15 unit test cases (Tier 1).
3. **Refactor `apps/web/src/components/ui/ExamCard.tsx`**:
   - Strip direct action buttons, add `onSelectExam` prop and click handler.
4. **Update `apps/web/src/test/exam-card.test.tsx`**:
   - Verify all 8 component test cases (Tier 2).
5. **Implement `apps/web/src/screens/ExamDetailScreen.tsx`**:
   - Structured header, domains with weights, 3 modes, return button, active session alert.
6. **Implement `apps/web/src/test/exam-detail-screen.test.tsx`**:
   - Verify all 10 component test cases (Tier 2).
7. **Verify Suite**:
   - Run `npm run test --workspace=@zenith-cert/web` to confirm all existing (231) + new (≥33) tests pass with 100% success.
