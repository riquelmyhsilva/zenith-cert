# Specification Mining & Architecture Survey Report: R1-R5 Exam Selection & Dedicated Exam Pages

**Agent**: `spec_miner_survey_1`  
**Date**: 2026-09-11  
**Target Project**: Zenith Cert Monorepo (`packages/shared`, `apps/web`, `functions`)  
**Scope**: Requirements R1-R5 from `ORIGINAL_REQUEST.md` (Exam Hub Grid, SPA Routing, Dedicated Exam Screen, Session Resumption, and Test Integrity)

---

## 1. Observation

Direct examination of authoritative specification sources across the codebase yielded the following observations:

### 1.1 Specification Source: `packages/shared/src/exam-registry.ts` (aka `exam-definitions.ts`)
*Note: Referenced in `ORIGINAL_REQUEST.md` as `exam-definitions.ts`, the actual authoritative file is `packages/shared/src/exam-registry.ts` and re-exported via `packages/shared/src/index.ts`.*

- **Lines 1–20**: Type contracts for exam definitions and topics:
  ```typescript
  export interface ExamTopicDefinition {
    id: string;
    label: string;
    matchPatterns: string[];
    officialWeight: number; // e.g., 0.33 for 33%
  }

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

  export interface ExamTopicCounts {
    total: number;
    byTopic: Record<string, number>; // key: topic.id -> count
  }
  ```

- **Lines 27–180**: `EXAMS_REGISTRY` contains 5 certifications:
  1. **`DP-900`** (`status: 'active'`):
     - Provider: `"MICROSOFT AZURE"`
     - Title: `"Azure Data Fundamentals"`
     - Description: `"Conceitos de dados relacionais e não relacionais, cargas de trabalho analíticas e pipelines de dados na nuvem Azure."`
     - Official Config: `questionCount: 40`, `timeLimitMinutes: 60`
     - 4 Topics: `relational data` (33%), `analytics workloads` (23%), `non-relational data` (22%), `core data concepts` (22%).
  2. **`DP-700`** (`status: 'active'`):
     - Provider: `"MICROSOFT FABRIC"`
     - Title: `"Fabric Data Engineer Associate"`
     - Description: `"Planejamento, ingestão, transformação e governança de soluções de dados analíticos com o Microsoft Fabric."`
     - Official Config: `questionCount: 45`, `timeLimitMinutes: 90`
     - 4 Topics: `ingest-and-transform` (40%), `monitor-and-optimize` (30%), `security-and-governance` (20%), `analytics-architecture` (10%).
  3. **`DP-600`** (`status: 'active'`):
     - Provider: `"MICROSOFT FABRIC"`
     - Title: `"Fabric Analytics Engineer Associate"`
     - Description: `"Planejamento, preparação, modelagem semântica e análise de soluções de dados com o Microsoft Fabric."`
     - Official Config: `questionCount: 45`, `timeLimitMinutes: 90`
     - 4 Topics: `prepare-and-serve` (45%), `semantic-models` (30%), `plan-and-implement` (15%), `explore-and-analyze` (10%).
  4. **`AZ-900`** (`status: 'coming_soon'`):
     - Provider: `"MICROSOFT AZURE"`, Title: `"Azure Fundamentals"`, Badge: `"AZ-900"`.
     - Official Config: `questionCount: 40`, `timeLimitMinutes: 60`. Topics: `[]`.
  5. **`AI-900`** (`status: 'coming_soon'`):
     - Provider: `"MICROSOFT AZURE"`, Title: `"Azure AI Fundamentals"`, Badge: `"AI-900"`.
     - Official Config: `questionCount: 40`, `timeLimitMinutes: 60`. Topics: `[]`.

- **Lines 185–240**: Utility functions exported:
  - `getExamDefinition(id?: string | null): ExamDefinition | undefined`: Case-insensitive ID lookup.
  - `getActiveExams(): ExamDefinition[]`: Returns active exams (`DP-900`, `DP-700`, `DP-600`).
  - `matchQuestionTopic(questionTopic?: string | null, topicDef?: ExamTopicDefinition | null): boolean`: Flexible matching against `id`, `label`, and `matchPatterns`.
  - `computeExamTopicCounts(questions, exam): ExamTopicCounts`: Dynamically computes total questions and questions per topic ID.

### 1.2 Specification Source: `packages/shared/src/question-schemas.ts`
- **Lines 291–298**: `ExamConfig` interface:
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

### 1.3 Specification Source: `apps/web/src/lib/sessionStorage.ts`
- **Lines 7–21**: `ActiveExamSession` interface:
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
- **Storage Keys**: `ACTIVE_EXAM_SESSION_KEY = 'zenith_active_exam_session'` (checked in `localStorage`, fallback in `sessionStorage`).
- **Cloud Drafts**: Firestore `exam_drafts/{userId}` via `saveCloudExamDraft`, `fetchCloudExamDraft`, and `deleteCloudExamDraft`.

### 1.4 Specification Source: `apps/web/src/components/ui/ExamCard.tsx`
- **Lines 9–16**: Current `ExamCardProps`:
  ```typescript
  export interface ExamCardProps {
    exam: ExamDefinition;
    questions?: Question[];
    onStartExam?: (config: ExamConfig) => void;
    onCustomize?: (exam: ExamDefinition) => void;
    isAdmin?: boolean;
    onOpenDebug?: (exam: ExamDefinition) => void;
  }
  ```
- **Lines 98–176**: Currently embeds direct execution buttons on every card:
  - `start-official-exam-btn-${exam.id}`
  - `start-study-exam-btn-${exam.id}`
  - `customize-exam-btn-${exam.id}`
  - `start-full-exam-btn-${exam.id}`
  - `start-debug-exam-btn-${exam.id}`
  *(Violates R1; needs refactoring to clean clickable card).*

### 1.5 Specification Source: `apps/web/src/screens/HubScreen.tsx`
- Currently renders `ExamCard` inside an Active and Coming Soon grid, managing `CustomExamModal` and `DebugExamSetup` directly from the hub.
- Renders global resumption card if `activeSession` exists.

### 1.6 Specification Source: `apps/web/src/App.tsx`
- View state is currently in-memory: `type ViewMode = 'hub' | 'analytics' | 'review' | 'exam' | 'results';`
- Does not currently synchronize `/simulados/:examId` with browser history or URL bar.
- `executeStartExam(config: ExamConfig)` handles question filtering, Cloud Function fallback via `getExamSessionApi`, session initialization (`newSession`), saving to storage, and transitioning `view` to `'exam'`.
- `handleResumeExam()` restores `activeSession`, validates questions, and transitions `view` to `'exam'`.

### 1.7 Specification Source: `firebase.json`
- **Lines 53–56**: SPA rewrite is already configured in Firebase Hosting:
  ```json
  {
    "source": "**",
    "destination": "/index.html"
  }
  ```
  Any route like `/simulados/dp-700` is guaranteed to serve `/index.html`.

### 1.8 Specification Source: Existing Test Suite
- `npm run test --workspace=@zenith-cert/web` executes 30 test files and 231 tests (all currently passing).
- `apps/web/src/test/exam-card.test.tsx` explicitly checks old button IDs (`start-official-exam-btn-dp-700`, `start-study-exam-btn-dp-700`, etc.), which must be updated under R5 to test clean card presentation and navigation click behavior.
- `npm run build` compiles `@zenith-cert/shared`, `@zenith-cert/web`, and `functions` with 0 errors.

---

## 2. Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | R1: Hub Grid | Clean Visual Exam Card | Exam card in Hub without action buttons or modals; displays badge, provider, title, description, and status | `ExamDefinition`, `questions?: Question[]`, `onSelectExam: (exam) => void` | Rendered clean card component (`data-testid="exam-card-<id>"`) | If `status === 'coming_soon'`, card is disabled/non-interactive | `packages/shared/src/exam-registry.ts`, `ORIGINAL_REQUEST.md § R1` |
| 2 | R1: Hub Grid | Active vs. Preparation Grouping | Grid separates active exams from "Em Preparação" (coming soon) | `EXAMS_REGISTRY` | 2 grid sections: Active (DP-900, DP-700, DP-600) and Coming Soon (AZ-900, AI-900) | Empty list fallback if no exams match status | `apps/web/src/screens/HubScreen.tsx:61-63` |
| 3 | R2: Routing | SPA Route for Dedicated Exam | Direct access and navigation to `/simulados/:examId` (e.g. `/simulados/dp-700`) | URL pathname `/simulados/:examId` | Loads dedicated exam view for matching `ExamDefinition` | If `examId` is invalid or not found, redirect to `/simulados` or display 404/not-found fallback | `firebase.json:54-56`, `ORIGINAL_REQUEST.md § R2` |
| 4 | R2: Routing | Browser History Synchronization | Navigating into and out of exam page pushes browser history entries; Back/Forward buttons navigate properly | Browser history `pushState` / `popstate` or React Router | Updated browser history and view state | URL and view stay in sync even on page reload | `ORIGINAL_REQUEST.md § R2` |
| 5 | R2: Routing | Return to Hub Navigation | Breadcrumb / Back button on dedicated exam page to return to Hub | Click event on `data-testid="return-to-hub-btn"` | Navigates to `/simulados` (Hub view), updates URL and history | No-op if already on Hub | `ORIGINAL_REQUEST.md § R2` |
| 6 | R3: Config Screen | Exam Structured Header & Metadata | Dedicated page renders provider, title, badge, detailed description, official question count, time limit | `exam: ExamDefinition`, `allQuestions?: Question[]` | Structured UI layout with badges, duration pill, question count pill | Falls back gracefully if questions array is empty | `packages/shared/src/exam-registry.ts:8-20` |
| 7 | R3: Config Screen | Official Domains & Topics Breakdown | Lists official topics with weight percentages and real-time available question counts | `exam.topics`, `computeExamTopicCounts(questions, exam)` | List/grid of topics showing label, weight (e.g. 40%), and available count (`byTopic[id]`) | Displays 0 count if no questions loaded yet | `packages/shared/src/exam-registry.ts:213-239` |
| 8 | R3: Config Screen | Modo Simulado Oficial | Launches official timed simulation: official questions count, official time limit, sanitized questions, no instant feedback | User clicks `data-testid="start-official-mode-btn"` | Triggers `onStartExam({ mode: 'official', timeLimitMinutes: officialConfig.timeLimitMinutes, count: officialConfig.questionCount, certification: exam.id })` | If active session exists, triggers R4 alert or overwrite prompt | `packages/shared/src/question-schemas.ts:291-298`, `ORIGINAL_REQUEST.md § R3` |
| 9 | R3: Config Screen | Modo Prática / Estudo | Launches untimed study simulation: feedback and explanation immediately after checking each question | User clicks `data-testid="start-study-mode-btn"` | Triggers `onStartExam({ mode: 'study', timeLimitMinutes: 0, count: officialConfig.questionCount, certification: exam.id })` | If active session exists, triggers R4 alert or overwrite prompt | `packages/shared/src/question-schemas.ts:291-298`, `ORIGINAL_REQUEST.md § R3` |
| 10 | R3: Config Screen | Modo Personalizado | Customization controls for domain filter (all or specific topic) and question count (15, 30, standard, all) | Topic select, count select, mode select | Triggers `onStartExam({ mode, timeLimitMinutes, topic, count, certification: exam.id })` | Validation: count must be positive integer | `apps/web/src/components/ui/CustomExamModal.tsx`, `ORIGINAL_REQUEST.md § R3` |
| 11 | R3: Config Screen | Admin Debug Setup Integration | Admin-only debug exam setup access per certification | `isAdmin: boolean`, `exam: ExamDefinition` | Opens debug setup scoped to current exam questions | Non-admins cannot see or trigger debug setup | `apps/web/src/App.tsx:357-362` |
| 12 | R4: Session Resumption | Active Session Detection for Exam | Checks if active/paused session matches current exam ID | `activeSession: ActiveExamSession \| null`, `exam.id` | Matching boolean: `activeSession.config.certification.toUpperCase() === exam.id.toUpperCase()` | Case-insensitive match, handles undefined/null certification | `apps/web/src/lib/sessionStorage.ts:7-21` |
| 13 | R4: Session Resumption | Dedicated Exam Active Session Alert | Displays prominent resumption banner on dedicated exam screen with progress, time spent, flagged count | `activeSession` | Alert component with "Retomar Simulado Pausado" and "Descartar sessão" | Hidden if no active session exists for this exam | `ORIGINAL_REQUEST.md § R4`, `apps/web/src/screens/HubScreen.tsx:226-296` |
| 14 | R4: Session Resumption | Resume Existing Session | Restores active session state without resetting answers or timer | Click `data-testid="resume-exam-btn"` | Calls `onResumeExam()`, restores question set and answers, transitions to `ExamScreen` | Safely handles missing answers via full questions map | `apps/web/src/App.tsx:206-234` |
| 15 | R4: Session Resumption | Discard Active Session | Clears active session from local storage and Firestore draft | Click `data-testid="discard-session-btn"` | Calls `clearActiveExamSession()` + `deleteCloudExamDraft(userId)`, resets activeSession to null | Confirms with user before discarding | `apps/web/src/App.tsx:236-244` |
| 16 | R4: Execution Transition | Transition to ExamScreen | Transitions view to `ExamScreen` with configured `ExamConfig` and question set | `config: ExamConfig`, `questions: Question[]` | Sets `activeConfig`, `activeQuestions`, `activeSession`, sets view to `'exam'` | Cloud function fallback (`getExamSessionApi`) if questions pool empty | `apps/web/src/App.tsx:90-179` |
| 17 | R5: Testing & Integrity | Unit Tests for Clean ExamCard | Tests clean presentation without action buttons, click navigation callback | Vitest + React Testing Library | Verified test assertions | Fails if old action buttons remain on card | `apps/web/src/test/exam-card.test.tsx` |
| 18 | R5: Testing & Integrity | Dedicated Exam Screen Tests | Tests dedicated exam screen metadata, modes, domain counts, and session alerts | Vitest + React Testing Library | Full test suite passing | Fails if mode parameters or topic weights mismatch | `apps/web/src/test/` |

---

## 3. Edge Cases

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | Route Matching | Direct URL with lowercase or mixed case ID (e.g., `/simulados/dp-700` or `/simulados/dp-600`) | `getExamDefinition(id)` normalizes via `id.trim().toUpperCase()`, successfully resolving `DP-700` or `DP-600`. |
| 2 | Route Matching | Direct URL with non-existent exam ID (e.g., `/simulados/invalid-999`) | `getExamDefinition` returns `undefined`. System must handle by displaying an error state with a button to return to Hub or redirecting to `/simulados`. |
| 3 | Route Matching | Direct URL to a `coming_soon` exam (e.g., `/simulados/az-900`) | Exam exists in registry but `status === 'coming_soon'`. Dedicated screen should display "Em Preparação" notice, disabling mode start actions, or Hub card should prevent clicking. |
| 4 | Topic Filtering | Question topic has partial or case-mismatched string (e.g. `"ingest and transform"` vs `"Ingest and transform data"`) | `matchQuestionTopic` checks `topicDef.id`, `topicDef.label`, and all strings in `matchPatterns`, returning `true`. |
| 5 | Topic Filtering | Exam has 0 questions loaded in memory for a domain | `computeExamTopicCounts` defaults to `0` for that topic key, avoiding `undefined` or NaN in UI. |
| 6 | Modo Personalizado | User selects `"all"` for domain in custom mode | `config.topic` is mapped to `null`, ensuring questions are sampled across all domains according to official weights. |
| 7 | Modo Personalizado | User selects question count greater than total questions available in bank | `generateExamSet` clamps selection to `Math.min(count, filtered.length)`, returning all available questions without duplicating or throwing errors. |
| 8 | Active Session Alert | User has an active session for `DP-900`, but navigates to dedicated page of `DP-700` | The dedicated screen for `DP-700` checks `activeSession.config.certification === 'DP-700'`. Since it does not match, the DP-700 screen does NOT show the resumption banner. If user starts a DP-700 exam, `OverwriteSessionModal` triggers to prevent overwriting DP-900 session without confirmation. |
| 9 | Active Session Alert | User has an active session for `DP-700` and opens `/simulados/dp-700` | Resumption alert is displayed on the `DP-700` screen with progress percentage, time spent, and Resume/Discard buttons. |
| 10 | Browser History | User clicks Back in browser while on dedicated exam screen | Browser `popstate` event fires, application updates view state to Hub (`/simulados`), preserving all application state. |
| 11 | Direct Refresh | User refreshes page while on `/simulados/dp-700` | Firebase Hosting SPA rewrite serves `/index.html`, application parses path `/simulados/dp-700` on startup, and displays the `DP-700` dedicated page directly. |

---

## 4. Logic Chain

1. **R1 Analysis**:
   - In `apps/web/src/screens/HubScreen.tsx` and `ExamCard.tsx`, exam cards currently have 4–5 buttons: "Iniciar Modo Simulado Real", "Modo Prática", "Personalizar", "Banco Completo", and "Simulado de Debug (Admin)".
   - `ORIGINAL_REQUEST.md § R1` mandates: *"A tela de Simulados deve apresentar uma grade limpa e moderna dos exames (ativos e em preparação) sem botões de início imediato ou modais diretos nos cards. Cada card de exame deve destacar a identificação da certificação (badge, provedor, título, descrição concisa e status), funcionando como ponto de entrada clicável para a página dedicada do respectivo exame."*
   - Therefore, `ExamCard` must be refactored: remove the action button bar; turn active cards into interactive clickable containers that invoke navigation (e.g., `onSelectExam(exam)` or `href="/simulados/${exam.id.toLowerCase()}"`); keep "EM PREPARAÇÃO" for inactive exams (`AZ-900`, `AI-900`).

2. **R2 Analysis**:
   - `ORIGINAL_REQUEST.md § R2` mandates: *"Ao selecionar um exame na grade (ex: DP-700), o sistema deve navegar para uma tela/página dedicada (ex: `/simulados/dp-700`), mantendo compatibilidade com histórico de navegação do navegador (botão voltar / URL direta) e com o roteamento SPA existente no Firebase Hosting."*
   - In `firebase.json:54-56`, Firebase Hosting already routes `**` to `/index.html`.
   - `apps/web/package.json:24` already lists `"react-router-dom": "^6.28.0"`.
   - The app can either use `react-router-dom` (`BrowserRouter` / `<Routes>` / `<Route>`) or URL/history synchronization (`window.location.pathname` + `window.history.pushState` / `popstate`).
   - Using a routing mechanism that synchronizes URL `/simulados/:examId` satisfies both direct URL landing and browser back/forward buttons, while dedicated page includes a "Voltar para Simulados" button.

3. **R3 Analysis**:
   - `ORIGINAL_REQUEST.md § R3` mandates: *"A tela dedicada da certificação deve exibir a visão estruturada do exame selecionado (título, provedor, descrição detalhada, tópicos/domínios oficiais com quantitativo de questões disponíveis e tempo estimado) e disponibilizar a seleção clara do modo de execução desejado: 1. Modo Simulado Oficial, 2. Modo Prática / Estudo, 3. Modo Personalizado."*
   - All data for this screen is already modeled in `packages/shared/src/exam-registry.ts`:
     - `exam.title`, `exam.provider`, `exam.badge`, `exam.description`.
     - `exam.officialConfig.questionCount` (e.g. 45 for DP-700, 40 for DP-900).
     - `exam.officialConfig.timeLimitMinutes` (e.g. 90 min for DP-700, 60 min for DP-900).
     - `exam.topics` (with `officialWeight` and `computeExamTopicCounts` for available question counts).
   - The 3 modes map directly to `ExamConfig`:
     - **Oficial**: `{ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, count: exam.officialConfig.questionCount, certification: exam.id }`.
     - **Prática / Estudo**: `{ mode: 'study', timeLimitMinutes: 0, count: exam.officialConfig.questionCount, certification: exam.id }`.
     - **Personalizado**: `{ mode: 'study' | 'official', timeLimitMinutes, topic: selectedTopic === 'all' ? null : selectedTopic, count: selectedCount, certification: exam.id }`.

4. **R4 Analysis**:
   - `ORIGINAL_REQUEST.md § R4` mandates: *"Caso haja uma sessão ativa/pausada para o exame selecionado, a interface deve alertar o usuário e disponibilizar as opções de retomar a sessão em andamento ou descartá-la para iniciar uma nova tentativa. O acionamento de qualquer modo deve inicializar a sessão de exame com a configuração correspondente (`ExamConfig`) e transicionar adequadamente para o fluxo de execução (`ExamScreen`)."*
   - In `apps/web/src/lib/sessionStorage.ts`, `getActiveExamSession()` returns the current `ActiveExamSession`.
   - The session has `config.certification`.
   - If `activeSession && activeSession.config.certification?.toUpperCase() === exam.id.toUpperCase()`, display an alert on the dedicated page with:
     - Answered questions vs total questions (`answeredCount` of `totalCount`, percentage bar).
     - Time spent (`timeSpent` formatted).
     - Flagged questions count (`flaggedIndices.length`).
     - "Retomar Simulado Pausado" button calling `onResumeExam()`.
     - "Descartar sessão" button calling `onDiscardSession()`.
   - Starting any mode calls `executeStartExam(config)` which launches `ExamScreen`.

5. **R5 Analysis**:
   - `ORIGINAL_REQUEST.md § R5` mandates: *"Todas as suítes de testes automatizados do monorepo devem ser atualizadas para cobrir o novo fluxo de navegação e componentes, garantindo que testes de regressão, testes unitários de componentes e o build de produção executem com 100% de sucesso."*
   - Current tests in `apps/web/src/test/exam-card.test.tsx` test old buttons on `ExamCard`. Updating `ExamCard` requires updating this test file to test clean card presentation and click navigation.
   - New tests must be added to cover `ExamDetailScreen` (metadata display, topic weights, mode selections, active session alert, resume/discard, return navigation).
   - Running `npm run test --workspace=@zenith-cert/web` and `npm run build` will verify full monorepo integrity.

---

## 5. Architectural Contracts & Interfaces

### 5.1 Component Contracts

#### A. Refactored `ExamCard` (`apps/web/src/components/ui/ExamCard.tsx`)
```typescript
export interface ExamCardProps {
  exam: ExamDefinition;
  questions?: Question[];
  onSelectExam: (exam: ExamDefinition) => void;
}
```
**Key Behavior**:
- When `exam.status === 'active'`:
  - Card is an interactive, clickable surface (`cursor-pointer`).
  - Container has `data-testid={`exam-card-${exam.id.toLowerCase()}`}`.
  - Displays `exam.badge`, `exam.provider`, `exam.title`, and `exam.description`.
  - Displays summary chip/pill of official questions (`${questionCount}Q`) and duration (`${timeLimit} Min`).
  - Clicking card triggers `onSelectExam(exam)`.
  - **NO** immediate start buttons (`start-official-exam-btn`, etc.) or modal triggers on card.
- When `exam.status === 'coming_soon'`:
  - Displays badge, provider, title, description.
  - Displays badge `"EM PREPARAÇÃO"` (`data-testid="coming-soon-badge"` or text).
  - Disabled / non-clickable.

#### B. Dedicated Exam Screen Component (`ExamDetailScreen.tsx`)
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
**Layout Elements**:
1. **Top Bar**:
   - Back button: `data-testid="return-to-hub-btn"` ("← Voltar para Simulados"), calls `onReturnHub()`.
2. **Hero Header**:
   - Provider uppercase label (`exam.provider`).
   - Badge pill (`exam.badge`).
   - Title heading (`exam.title`).
   - Detailed description (`exam.description`).
3. **Key Metadata Ribbon**:
   - Quantitativo oficial de questões: `exam.officialConfig.questionCount` (e.g. 45 questões).
   - Tempo estimado: `exam.officialConfig.timeLimitMinutes` (e.g. 90 minutos).
   - Questões disponíveis no banco: `dynamicTotal` from `computeExamTopicCounts`.
4. **Active Session Resumption Alert (R4)**:
   - Condition: `activeSession && activeSession.config.certification?.toUpperCase() === exam.id.toUpperCase()`.
   - Shows: answered count, total count, progress bar, time spent, flagged count.
   - Action 1: `data-testid="resume-exam-btn"` ("Retomar Simulado Pausado").
   - Action 2: `data-testid="discard-session-btn"` ("Descartar sessão").
5. **Structured Domains / Topics Section**:
   - Lists each topic in `exam.topics`.
   - Shows topic `label`.
   - Shows official weight: `${Math.round(topic.officialWeight * 100)}%`.
   - Shows available questions count in bank for that topic: `byTopic[topic.id]`.
6. **Execution Modes Grid (R3)**:
   - **Mode 1: Simulado Oficial**
     - Button: `data-testid="start-official-mode-btn"`
     - Config: `{ mode: 'official', timeLimitMinutes: exam.officialConfig.timeLimitMinutes, certification: exam.id, count: exam.officialConfig.questionCount }`
     - Description: Cronometrado, pontuação oficial, gabarito ao final.
   - **Mode 2: Prática / Estudo**
     - Button: `data-testid="start-study-mode-btn"`
     - Config: `{ mode: 'study', timeLimitMinutes: 0, certification: exam.id, count: exam.officialConfig.questionCount }`
     - Description: Sem tempo limite, feedback e explicação imediata por questão.
   - **Mode 3: Simulado Personalizado**
     - Inputs: Topic filter (`<select id="custom-topic">`), Question count (`<select id="custom-count">`), Mode toggle (`official` vs `study`).
     - Button: `data-testid="start-custom-mode-btn"`
     - Config: `{ mode, timeLimitMinutes: mode === 'official' ? exam.officialConfig.timeLimitMinutes : 0, topic: topic === 'all' ? null : topic, count, certification: exam.id }`
   - **Mode 4 (Admin Only)**:
     - Simulado de Debug setup modal trigger if `isAdmin`.

### 5.2 Routing & History Protocol (R2)

- **Route Structure**:
  - Hub: `/` or `/simulados`
  - Dedicated Exam: `/simulados/:examId` (e.g. `/simulados/dp-700`, `/simulados/dp-900`, `/simulados/dp-600`)
- **Direct Link Support**:
  - On application mount, inspect `window.location.pathname`.
  - If pathname matches `/simulados/([a-zA-Z0-9-]+)`, extract `examId`.
  - Lookup `getExamDefinition(examId)`.
  - If valid active exam, render dedicated exam screen directly.
- **History Updates**:
  - When user clicks an exam card: `window.history.pushState({ view: 'exam-detail', examId: exam.id }, '', `/simulados/${exam.id.toLowerCase()}`)`.
  - When user clicks "Voltar para Simulados": `window.history.pushState({ view: 'hub' }, '', '/simulados')` (or `window.history.back()`).
  - Listener: `window.addEventListener('popstate', (e) => ...)` to synchronize view state with browser back/forward navigation.
  - Or wrap with `react-router-dom` (`BrowserRouter` / `<Routes>` / `<Route>`) in `App.tsx`.

---

## 6. Caveats

1. **No Backend or Database Changes Required**: The Firestore schema, Firebase Functions, and question schemas in `@zenith-cert/shared` already fully support multi-certification exams (`DP-900`, `DP-700`, `DP-600`), dynamic topic matching, and `ExamConfig`. No migrations or Cloud Function modifications are necessary.
2. **`AZ-900` and `AI-900` Status**: Both are marked as `coming_soon` with 0 topics. They must remain visible in the "Em Preparação" section but non-executable.
3. **Session Overwrite Flow**: When a user attempts to start an exam while an active session for *another* exam exists, the existing `OverwriteSessionModal` in `App.tsx` handles confirmation. If the active session is for the *same* exam, the dedicated exam page alerts the user directly (R4).

---

## 7. Conclusion

The specification is clear, authoritative, and completely consistent across `@zenith-cert/shared`, `apps/web`, and `firebase.json`:
- **R1** is achieved by stripping execution buttons from `ExamCard`, highlighting certification identity, and turning each card into a clickable route entrance.
- **R2** is achieved by introducing `/simulados/:examId` routing with browser history support (`pushState`/`popstate` or `react-router-dom`), fully compatible with Firebase Hosting's `** -> /index.html` rewrite.
- **R3** is achieved via `ExamDetailScreen` displaying structured metadata, official domains/weights, available questions count, and the 3 distinct execution modes (Oficial, Prática/Estudo, Personalizado).
- **R4** is achieved by checking `activeSession.config.certification === exam.id` on the dedicated screen, displaying a resume/discard banner, and passing `ExamConfig` to `executeStartExam` to transition to `ExamScreen`.
- **R5** is verified by updating `apps/web/src/test/exam-card.test.tsx`, adding dedicated screen tests, and validating 100% pass on Vitest and `npm run build`.

---

## 8. Verification Method

To verify the discovered specification and future implementation:
1. **Vitest Unit & Integration Suites**:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   *Expected*: All 30+ suites pass without failures.
2. **TypeScript & Production Build**:
   ```bash
   npm run build
   ```
   *Expected*: Typecheck (`tsc`) and Vite build succeed across all workspaces with exit code 0.
3. **Dedicated Screen & Card Verification**:
   - Inspect `ExamCard.tsx`: No `onStartExam` buttons rendered directly on card; card has click handler navigating to exam route.
   - Inspect `ExamDetailScreen.tsx`: Renders metadata, domains, 3 execution mode cards, and conditional resumption banner.
   - Test browser navigation: Direct URL `/simulados/dp-700` loads Fabric Data Engineer screen; clicking "Voltar" navigates back to Hub.
