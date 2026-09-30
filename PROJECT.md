# Project: Zenith Cert Exam Selection & Presentation Flow Refactoring

## Architecture
- Module/package boundaries:
  - `packages/shared`: Shared exam definitions, schemas, `EXAMS_REGISTRY`, `computeExamTopicCounts`, `ExamConfig`.
  - `apps/web`: React SPA frontend with Firebase Hosting catch-all rewrite (`** -> /index.html`).
    - `components/ui/ExamCard.tsx`: Clean clickable exam presentation.
    - `screens/HubScreen.tsx`: Hub screen with exam grid.
    - `screens/ExamDetailScreen.tsx`: Dedicated certification configuration screen.
    - `screens/ExamScreen.tsx`: Exam runner screen.
    - `App.tsx`: App shell, navigation router, session state coordinator.
    - `test/`: Vitest test suites (Tiers 1-4).
  - `functions`: Backend Cloud Functions.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Clean Visual Exam Card | Card in Hub without direct buttons; displays badge, provider, title, description, status chips | M1 | ORIGINAL_REQUEST § R1 |
| 2 | Active vs Coming Soon Grouping | Clean grid separating active exams from "Em Preparação" | M1 | ORIGINAL_REQUEST § R1 |
| 3 | Dedicated Exam Screen UI & Metadata | Detailed header with title, provider, badge, description, official count and estimated time | M2 | ORIGINAL_REQUEST § R3 |
| 4 | Official Domains & Topics Breakdown | Breakdown of official domains with weights and dynamic question counts | M2 | ORIGINAL_REQUEST § R3 |
| 5 | Modo Simulado Oficial | Timed official simulation launcher with official count and timer | M2 | ORIGINAL_REQUEST § R3 |
| 6 | Modo Prática / Estudo | Untimed study simulation launcher with immediate feedback | M2 | ORIGINAL_REQUEST § R3 |
| 7 | Modo Personalizado | Custom mode with topic filter and question count selection | M2 | ORIGINAL_REQUEST § R3 |
| 8 | Return to Hub Button | Intuitive button to return to Hub from dedicated exam screen | M2 | ORIGINAL_REQUEST § R2 |
| 9 | SPA Route `/simulados/:examId` | Route support for dedicated exam view and direct URL loading | M3 | ORIGINAL_REQUEST § R2 |
| 10 | Browser History Sync | Synchronization with browser Back and Forward history (`popstate`/`pushState`) | M3 | ORIGINAL_REQUEST § R2 |
| 11 | Active Session Resumption & Discard | Dedicated screen alert showing active session with resume/discard options | M3 | ORIGINAL_REQUEST § R4 |
| 12 | Transition to ExamScreen | Transitioning to exam runner passing `ExamConfig` | M3 | ORIGINAL_REQUEST § R4 |
| 13 | Monorepo Test Suite & Build Passing | 100% passing tests and production build | M4 | ORIGINAL_REQUEST § R5 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | M1: Hub Grid & Clean ExamCard | Refactor `ExamCard.tsx` and `HubScreen.tsx` for clean presentation and click navigation | none | PLANNED |
| 2 | M2: Dedicated Exam Detail & Mode Setup | Create `ExamDetailScreen.tsx` with metadata, topics/weights, 3 modes, return button | none | PLANNED |
| 3 | M3: SPA Routing, History & Session Integration | Implement routing in `App.tsx` (`/simulados/:examId`), history sync, active session alert/actions, and execution transition | M1, M2 | PLANNED |
| 4 | M4: Final Milestone (E2E Pass & Hardening) | Run full test suite, pass 100% of E2E tests, Tier 5 adversarial hardening | M3, TEST_READY | PLANNED |

## Interface Contracts
### `ExamCard` ↔ `HubScreen`
- Props:
  - `exam: ExamDefinition`
  - `questions?: Question[]`
  - `onSelectExam: (exam: ExamDefinition) => void`
- Clicking an active card invokes `onSelectExam(exam)`.
- Cards do not contain direct action buttons.

### `ExamDetailScreen` ↔ `App.tsx`
- Props:
  - `exam: ExamDefinition`
  - `questions?: Question[]`
  - `activeSession?: ActiveExamSession | null`
  - `onResumeExam?: () => void`
  - `onDiscardSession?: () => void`
  - `onStartExam: (config: ExamConfig) => void`
  - `onReturnHub: () => void`
  - `isAdmin?: boolean`
  - `onStartDebugExam?: (questions: Question[], config: ExamConfig) => void`
- Actions:
  - Returning to hub calls `onReturnHub()`.
  - Starting a mode calls `onStartExam(config)`.
  - Resuming calls `onResumeExam()`.
  - Discarding calls `onDiscardSession()`.

### Routing Contract
- URLs:
  - `/` or `/simulados` -> `HubScreen`
  - `/simulados/:examId` (e.g. `/simulados/dp-700`, case-insensitive) -> `ExamDetailScreen`
  - `/telemetria` -> `AnalyticsScreen`
  - `/revisao` -> `ReviewScreen`
- Browser Back/Forward changes view accordingly without full page reload.

## Code Layout
- `apps/web/src/components/ui/ExamCard.tsx` — Exam card component
- `apps/web/src/screens/HubScreen.tsx` — Hub screen
- `apps/web/src/screens/ExamDetailScreen.tsx` — Dedicated exam screen
- `apps/web/src/App.tsx` — Root application and router
- `apps/web/src/test/` — Unit, component, integration, and E2E flow tests
