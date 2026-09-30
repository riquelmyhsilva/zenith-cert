# E2E Test Infra: Zenith Cert Exam Selection & Presentation Flow

## Test Philosophy
- Opaque-box, requirement-driven. Derives from `ORIGINAL_REQUEST.md` (R1-R5).
- Methodology: Category-Partition + Boundary Value Analysis + Pairwise Combinations + Real-World Workload Testing.

## Feature Inventory
| # | Feature | Source | Tier 1 (Unit/Helpers) | Tier 2 (Components) | Tier 3 (Integration) | Tier 4 (E2E Scenarios) |
|---|---------|--------|:---------------------:|:-------------------:|:--------------------:|:----------------------:|
| F1 | Clean Visual Exam Card | ORIGINAL_REQUEST § R1 | ✓ | ✓ (5 tests) | ✓ | ✓ |
| F2 | Active vs Coming Soon Grouping | ORIGINAL_REQUEST § R1 | ✓ | ✓ | ✓ | ✓ |
| F3 | Dedicated Exam Screen UI & Metadata | ORIGINAL_REQUEST § R3 | ✓ | ✓ (5 tests) | ✓ | ✓ |
| F4 | Official Domains & Topics Breakdown | ORIGINAL_REQUEST § R3 | ✓ | ✓ | ✓ | ✓ |
| F5 | Modo Simulado Oficial | ORIGINAL_REQUEST § R3 | ✓ | ✓ | ✓ (3 tests) | ✓ |
| F6 | Modo Prática / Estudo | ORIGINAL_REQUEST § R3 | ✓ | ✓ | ✓ (3 tests) | ✓ |
| F7 | Modo Personalizado | ORIGINAL_REQUEST § R3 | ✓ | ✓ | ✓ (3 tests) | ✓ |
| F8 | Return to Hub Button | ORIGINAL_REQUEST § R2 | ✓ | ✓ | ✓ | ✓ (3 tests) |
| F9 | SPA Route `/simulados/:examId` | ORIGINAL_REQUEST § R2 | ✓ (5 tests) | ✓ | ✓ | ✓ (3 tests) |
| F10 | Browser History Sync (Back/Forward) | ORIGINAL_REQUEST § R2 | ✓ | ✓ | ✓ | ✓ (3 tests) |
| F11 | Active Session Resumption & Discard | ORIGINAL_REQUEST § R4 | ✓ | ✓ | ✓ (5 tests) | ✓ (3 tests) |
| F12 | Transition to ExamScreen | ORIGINAL_REQUEST § R4 | ✓ | ✓ | ✓ | ✓ (3 tests) |
| F13 | Monorepo Test & Build Integrity | ORIGINAL_REQUEST § R5 | ✓ | ✓ | ✓ | ✓ (100% build & test) |

## Test Architecture
- Test runner: Vitest (`npm run test --workspace=@zenith-cert/web`)
- Environment: jsdom, `@testing-library/react`, `@testing-library/jest-dom`
- Monorepo Build: `npm run build`
- Directory layout:
  - `apps/web/src/test/exam-navigation.test.ts` (Tier 1: routing helpers, slug parsing, config generation)
  - `apps/web/src/test/exam-card.test.tsx` (Tier 2: clean card presentation, click events)
  - `apps/web/src/test/exam-detail-screen.test.tsx` (Tier 2: metadata, domains, modes, return button)
  - `apps/web/src/test/dedicated-exam-integration.test.tsx` (Tier 3: active session alert, resume/discard, custom setup)
  - `apps/web/src/test/exam-flow-navigation.test.tsx` (Tier 4: end-to-end user navigation, history popstate, full flow)

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | Direct Landing on DP-700 & Study Mode Launch | F3, F4, F6, F9, F12 | Medium |
| 2 | Hub Card Click -> Dedicated Setup -> Official Simulation | F1, F3, F5, F9, F12 | Medium |
| 3 | Navigation to DP-700 -> Return to Hub -> Check Active Exams | F1, F8, F9, F10 | High |
| 4 | Paused DP-700 Session Resumption on Dedicated Screen | F3, F11, F12 | High |
| 5 | Paused Session Discard followed by Custom Simulation Launch | F7, F11, F12 | High |

## Coverage Thresholds
- Tier 1: ≥5 test cases (URL slug normalization, case-insensitivity, parameter parsing, config validation)
- Tier 2: ≥10 test cases (clean cards, metadata, topic lists, buttons)
- Tier 3: ≥10 test cases (active session detection, resume, discard, mode transitions)
- Tier 4: ≥5 realistic application scenarios (browser history back/forward, direct load, full cycle)
- Total new test cases: ≥30 test cases, with all 231 existing tests continuing to pass.
