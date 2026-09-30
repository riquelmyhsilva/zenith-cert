# Handoff Report: Milestone 2 — UI Design Patterns, Styling Conventions & Icon Usage Investigation for ExamDetailScreen

- **Agent**: Explorer 2 (`teamwork_preview_explorer_m2_2`)
- **Working Directory**: `/home/rx/Documents/zenith-cert/.agents/teamwork_preview_explorer_m2_2`
- **Milestone**: M2 (Dedicated Exam Detail & Mode Setup Screen)
- **Target Component**: `apps/web/src/screens/ExamDetailScreen.tsx`
- **Status**: COMPLETE

---

## 1. Observation

Direct observations from inspecting the styling architecture, package configuration, existing screens, and UI components in `apps/web`:

### 1.1 Package Dependencies & Icon Infrastructure (`apps/web/package.json`)
- **Critical Finding: `lucide-react` is NOT installed in `apps/web` or anywhere in the monorepo**:
  - `apps/web/package.json` (lines 12–27) includes:
    `@dnd-kit/core`, `@dnd-kit/utilities`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`, `@tanstack/react-query`, `@zenith-cert/shared`, `clsx`, `firebase`, `react`, `react-dom`, `react-router-dom`, `tailwind-merge`, `zod`.
  - There is NO `lucide-react` entry in `dependencies` or `devDependencies`.
  - Searching `node_modules` for `*lucide*` yields 0 matches.
  - **Existing Icon Implementation**: Across `apps/web/src/` (e.g. `HubScreen.tsx:185, 275`, `AnalyticsScreen.tsx:62, 101`, `ExamHeader.tsx:86, 103`, `OverwriteSessionModal.tsx:98, 110`, `ExitConfirmationModal.tsx:66, 98`), all icons are implemented as **handcrafted inline `<svg>` elements** modeled directly after Feather/Lucide vector paths with:
    `viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`
    or Unicode characters (`←`, `→`, `✔`, `✖`, `•`, `🐛`).
  - Attempting to use `import { ArrowLeft, Play, ... } from 'lucide-react'` in `ExamDetailScreen.tsx` will fail compilation in `tsc` and `vite build`.

### 1.2 Design System Tokens & Tailwind Configuration (`apps/web/tailwind.config.ts`)
- **`tailwind.config.ts`** (lines 8–50) maps semantic tokens to CSS variables:
  ```typescript
  colors: {
    bg: 'var(--bg)',
    surface: {
      DEFAULT: 'var(--surface)',
      secondary: 'var(--surface-secondary)',
    },
    'text-primary': 'var(--text-primary)',
    'text-secondary': 'var(--text-secondary)',
    'text-tertiary': 'var(--text-tertiary)',
    border: {
      DEFAULT: 'var(--border)',
      strong: 'var(--border-strong)',
    },
    correct: {
      text: 'var(--correct-text)',
      tint: 'var(--correct-tint)',
    },
    incorrect: {
      text: 'var(--incorrect-text)',
      tint: 'var(--incorrect-tint)',
    },
    review: {
      text: 'var(--review-text)',
      tint: 'var(--review-tint)',
    },
  },
  fontFamily: {
    sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
    mono: ['Inter', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
  },
  borderRadius: {
    badge: '4px',
    card: '6px',
    max: '8px',
  },
  boxShadow: {
    elevated: 'var(--shadow-elevated)',
  },
  darkMode: 'class',
  ```

### 1.3 CSS Variable Definitions & Theme Contract (`apps/web/src/styles/index.css`)
- **Light Theme (`:root`, lines 10–30)**:
  - `--bg: #FAFAFA`
  - `--surface: #FFFFFF`
  - `--surface-secondary: #F2F2F2`
  - `--text-primary: #171717`
  - `--text-secondary: #525252`
  - `--text-tertiary: #8A8A8A`
  - `--border: #E0E0E0`
  - `--border-strong: #C7C7C7`
  - `--correct-text: #1E7B34`, `--correct-tint: #E9F7EE`
  - `--incorrect-text: #C4342B`, `--incorrect-tint: #FCEBEA`
  - `--review-text: #A15C00`, `--review-tint: #FBF3E1`
  - `--shadow-elevated: 0 4px 12px rgba(0, 0, 0, 0.12)`
  - `--transition-speed: 140ms`
- **Dark Theme (`@media (prefers-color-scheme: dark)` and `.dark`, lines 33–73)**:
  - `--bg: #121212`
  - `--surface: #1A1A1A`
  - `--surface-secondary: #212121`
  - `--text-primary: #EDEDED`
  - `--text-secondary: #A3A3A3`
  - `--text-tertiary: #6E6E6E`
  - `--border: #2E2E2E`
  - `--border-strong: #3D3D3D`
  - `--correct-text: #4ADE80`, `--correct-tint: rgba(74, 222, 128, 0.12)`
  - `--incorrect-text: #F87171`, `--incorrect-tint: rgba(248, 113, 113, 0.12)`
  - `--review-text: #FBBF24`, `--review-tint: rgba(251, 191, 36, 0.12)`
  - `--shadow-elevated: 0 4px 16px rgba(0, 0, 0, 0.45)`
- **Typography & Accessibility Utilities (`index.css`, lines 76–96)**:
  - Base letter spacing: `-0.011em`, font-feature-settings `'cv02', 'cv03', 'cv04', 'cv11'`.
  - Accessible focus visible: `outline: 2px solid var(--text-primary); outline-offset: 2px;`.
  - `.tabular-nums`: `font-variant-numeric: tabular-nums; font-feature-settings: 'tnum';` used on all counters and numbers.

### 1.4 Existing Layout & Screen Width Conventions
- Standard application page shell across screens (`HubScreen.tsx:117`, `AnalyticsScreen.tsx:35`, `AppHeader.tsx:55`):
  - Page wrapper: `<div className="flex flex-col min-h-screen">`
  - Standard top navbar: `<AppHeader>` (height `h-14 bg-surface border-b border-border sticky top-0 z-40`)
  - Content container width constraint: `<main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-16">`
  - Background: Inherits `--bg` on body / root (`bg-bg text-text-primary`).

### 1.5 Existing Active Session Banner Pattern (`apps/web/src/screens/HubScreen.tsx:227–296`)
- Container:
  `bg-surface border-2 border-border-strong rounded-card p-5 md:p-6 mb-8 shadow-sm flex flex-col gap-4`
- Elements:
  - Pill badge: `font-mono text-xs font-bold px-2.5 py-1 bg-surface-secondary border border-border-strong rounded-badge text-text-primary uppercase tracking-wider`
  - Mode label: `font-mono text-xs font-semibold text-text-secondary`
  - Status chip: `font-mono text-[10px] font-semibold text-review-text px-2 py-0.5 bg-review-tint rounded-badge uppercase tracking-wider` ("SESSÃO PAUSADA")
  - Metric counters: `tabular-nums font-mono text-xs text-text-secondary` (Tempo, Revisão)
  - Progress bar container: `h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden`
  - Progress bar fill: `h-full bg-text-primary transition-all duration-150` with inline `style={{ width: `${percent}%` }}`
  - Primary resume action:
    `<button type="button" onClick={onResumeExam} data-testid="resume-exam-btn" className="py-2.5 px-5 bg-text-primary text-bg font-sans text-xs sm:text-sm font-semibold rounded-card hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer shadow-sm">`
  - Discard action:
    `<button type="button" onClick={onDiscardSession} data-testid="discard-session-btn" className="py-2.5 px-3 font-sans text-xs text-text-secondary hover:text-incorrect-text transition-colors cursor-pointer">`

### 1.6 Existing ExamCard Presentation Pattern (`apps/web/src/components/ui/ExamCard.tsx:56–96`)
- Provider eyebrow: `font-mono text-[11px] text-text-tertiary uppercase`
- Title: `font-sans text-lg font-semibold text-text-primary`
- Badge icon: `font-mono text-sm font-semibold p-2 bg-surface-secondary border border-border rounded-badge text-text-primary shrink-0`
- Description: `font-sans text-sm text-text-secondary leading-relaxed mb-5`
- Topics breakdown chips: `grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6 p-3 bg-surface-secondary rounded-card font-sans text-xs text-text-secondary` with `font-mono text-[11px] font-semibold bg-surface border border-border px-1.5 py-0.5 rounded shrink-0 tabular-nums`.

---

## 2. Logic Chain

Step-by-step reasoning linking observed patterns to the design and implementation of `ExamDetailScreen.tsx`:

1. **Absence of `lucide-react` library**:
   - *Observation*: `package.json` does not include `lucide-react`. The workspace uses inline SVGs.
   - *Logic*: An implementer attempting `import { ArrowLeft, Clock } from 'lucide-react'` will cause a build failure (`tsc` and `vite build`).
   - *Direct Action*: `ExamDetailScreen.tsx` must render inline SVGs with standard Lucide/Feather attributes (`viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`) or dedicated helper components.

2. **Color Tokens & Dark Mode Contract**:
   - *Observation*: The theme is driven by CSS variables configured in `tailwind.config.ts` and `index.css`. All components use semantic Tailwind classes without hardcoded hex values or duplicate `dark:` utilities.
   - *Logic*: By using `bg-bg`, `bg-surface`, `bg-surface-secondary`, `text-text-primary`, `text-text-secondary`, `text-text-tertiary`, `border-border`, and `border-border-strong`, `ExamDetailScreen.tsx` automatically supports both Light Mode (`#FAFAFA` / `#FFFFFF`) and Dark Mode (`#121212` / `#1A1A1A`) with zero CSS overrides.

3. **Screen Container & Top Navigation**:
   - *Observation*: `HubScreen`, `AnalyticsScreen`, and `ReviewScreen` all follow the same layout shell: `max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-16` with a sticky `AppHeader`.
   - *Requirement*: `SCOPE.md` specifies a top navigation bar with button `data-testid="return-to-hub-btn"` calling `onReturnHub()`.
   - *Logic*: `ExamDetailScreen.tsx` should either render `AppHeader currentTab="simulados"` and include a dedicated return breadcrumb bar (`← Voltar para Simulados` with `data-testid="return-to-hub-btn"`), or render a clean dedicated top header bar with the return button. Providing both the standard `AppHeader` (with `currentTab="simulados"`) AND an explicit breadcrumb button `data-testid="return-to-hub-btn"` inside the screen gives users full navigation context and satisfies all automated tests.

4. **Active Session Banner (R4)**:
   - *Observation*: `HubScreen` already implements an active session resumption card with test IDs `resume-exam-btn` and `discard-session-btn`.
   - *Requirement*: In `ExamDetailScreen.tsx`, if `activeSession && activeSession.config?.certification?.toUpperCase() === exam.id.toUpperCase()`, a prominent resumption banner must be displayed.
   - *Logic*: Replicating the exact styling and structure of `HubScreen`'s resumption card (with `border-2 border-border-strong`, progress bar, answered count, time spent, flagged count, and test IDs `resume-exam-btn` and `discard-session-btn`) provides total visual consistency across the app.

5. **Metadata Ribbon**:
   - *Observation*: `exam.officialConfig.questionCount` (e.g. 40 or 45), `exam.officialConfig.timeLimitMinutes` (e.g. 60 or 90), and available questions from `computeExamTopicCounts(questions, exam).total`.
   - *Logic*: A 3- or 4-item metadata ribbon (`bg-surface border border-border rounded-card p-4 grid grid-cols-2 sm:grid-cols-4 gap-4`) displaying:
     1. Questões Oficiais: `${exam.officialConfig.questionCount} questões`
     2. Duração do Exame: `${exam.officialConfig.timeLimitMinutes} minutos`
     3. Banco Disponível: `${totalAvailable} questões cadastradas`
     4. Nota de Corte / Formato: `700/1000 (Mínimo de aprovação)`

6. **Official Topics & Domains Breakdown**:
   - *Observation*: `exam.topics` contains `id`, `label`, `matchPatterns`, and `officialWeight` (e.g. `0.40` for 40%). `computeExamTopicCounts(questions, exam).byTopic` provides the available question count per topic.
   - *Logic*: Presenting each topic as a card or row with:
     - Domain Label (`font-sans text-sm font-semibold text-text-primary`)
     - Official Weight Pill (`font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary tabular-nums`: e.g. `40% do exame`)
     - Available Questions Count (`byTopic[t.id] ?? 0` questões disponíveis)
     - Proportional distribution bar (`h-1.5 w-full bg-surface-secondary rounded-full overflow-hidden` with `bg-text-secondary` width `t.officialWeight * 100%`).

7. **Execution Modes Layout (3 Main Modes + Admin Debug)**:
   - *Requirement*: R3 requires clear selection of:
     1. Modo Simulado Oficial: `data-testid="start-official-mode-btn"`
     2. Modo Prática / Estudo: `data-testid="start-study-mode-btn"`
     3. Modo Personalizado: `data-testid="start-custom-mode-btn"` (with topic and question count selection)
     4. Admin Debug: `data-testid="start-debug-exam-btn"` (if `isAdmin`)
   - *Logic*: A 3-column responsive card grid (`grid grid-cols-1 md:grid-cols-3 gap-6`) where each mode has:
     - Mode badge / chip (e.g. "SIMULAÇÃO REAL", "ESTUDO GUIADO", "CONFIGURÁVEL")
     - Mode icon (Shield/Play, BookOpen, Sliders)
     - Title and clear explanation
     - Parameter summary pills (timer, feedback type, question count)
     - Custom Mode controls: Inline dropdowns for `Filtrar por Domínio` and `Quantidade de Questões` directly inside the third card, allowing instant single-click configuration without modal interruption.
     - Action buttons with exact required test IDs.

---

## 3. Caveats

1. **Lucide Package Availability**:
   - `lucide-react` is not installed. Do NOT add `import { ... } from 'lucide-react'` in code. Use inline SVGs or helper icon components defined in the file.
2. **SPA Routing Separation**:
   - URL synchronization (`/simulados/:examId`, `pushState`/`popstate`) is scheduled for Milestone 3 (`App.tsx`). Milestone 2 must deliver `ExamDetailScreen.tsx` as a fully functional, self-contained view accepting props (`onReturnHub`, `onStartExam`, etc.).
3. **Admin Debug Trigger**:
   - `onStartDebugExam?: (questions: Question[], config: ExamConfig) => void` is optional on `ExamDetailScreenProps`. When `isAdmin` is true and `onStartDebugExam` is provided, the admin debug button (`data-testid="start-debug-exam-btn"`) should be rendered. If `DebugExamSetup` modal is used, it should be passed questions filtered for the current exam.

---

## 4. Conclusion & UI Implementation Blueprint

### 4.1 UI Layout Architecture for `ExamDetailScreen.tsx`

```
┌────────────────────────────────────────────────────────────────────────┐
│ AppHeader (sticky top-0, currentTab="simulados")                       │
├────────────────────────────────────────────────────────────────────────┤
│ <main className="max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-20">      │
│                                                                        │
│  [ ← Voltar para Simulados ] (data-testid="return-to-hub-btn")         │
│                                                                        │
│  [ ACTIVE SESSION ALERT BANNER (If session exists for this exam) ]     │
│  • Badge, Status "SESSÃO PAUSADA", Time, Flagged count                 │
│  • Progress bar: X de Y respondidas (Z%)                               │
│  • Buttons: [ Retomar Simulado ] [ Descartar sessão ]                  │
│                                                                        │
│  [ HERO HEADER ]                                                       │
│  • Provider (e.g. MICROSOFT FABRIC) + Badge (DP-700)                   │
│  • Exam Title (e.g. Fabric Data Engineer Associate)                    │
│  • Exam Full Description                                               │
│                                                                        │
│  [ METADATA RIBBON (4 Metric Cards) ]                                  │
│  • Questões Oficiais (45)  • Tempo Limite (90 min)                     │
│  • Banco Disponível (120Q) • Nota Mínima (700/1000)                    │
│                                                                        │
│  [ OFFICIAL DOMAINS & WEIGHTS BREAKDOWN ]                              │
│  • Grid of domain cards showing:                                       │
│    - Domain Label                                                      │
│    - Official Weight Percentage (e.g. 40%)                             │
│    - Available Questions in Bank (e.g. 38Q)                            │
│    - Distribution progress bar                                         │
│                                                                        │
│  [ EXECUTION MODES SELECTION (3 Cards Grid) ]                          │
│  ┌──────────────────┐ ┌──────────────────┐ ┌─────────────────────────┐ │
│  │ 1. Modo Simulado │ │ 2. Modo Prática  │ │ 3. Modo Personalizado   │ │
│  │    Oficial       │ │    / Estudo      │ │    (Inline Config)      │ │
│  │ • Timer: 90 min  │ │ • Sem cronômetro │ │ • Select Domínio        │ │
│  │ • 45 questões    │ │ • Feedback imedi.│ │ • Select Qtd (15/30/all)│ │
│  │ • Sem gabarito   │ │ • 45 questões    │ │ • Select Modo           │ │
│  │ [Iniciar Oficial]│ │ [Iniciar Estudo] │ │ [Iniciar Personalizado] │ │
│  │ (start-official- │ │ (start-study-    │ │ (start-custom-          │ │
│  │  mode-btn)       │ │  mode-btn)       │ │  mode-btn)              │ │
│  └──────────────────┘ └──────────────────┘ └─────────────────────────┘ │
│                                                                        │
│  [ ADMIN DEBUG ACCORDION/CARD (If isAdmin) ]                           │
│  • Button (data-testid="start-debug-exam-btn")                         │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Standard Lucide-Equivalent SVGs to Embed

The following inline SVG definitions conform exactly to Lucide specifications and match existing icons in `apps/web`:

```tsx
// 1. ArrowLeft (Back / Return)
export const ArrowLeftIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

// 2. Clock (Timer / Duration)
export const ClockIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

// 3. FileQuestion / Layers (Questions count)
export const LayersIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

// 4. ShieldCheck (Official simulation)
export const ShieldCheckIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

// 5. BookOpen (Study mode)
export const BookOpenIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

// 6. Sliders (Custom mode)
export const SlidersIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

// 7. AlertTriangle (Active session warning)
export const AlertTriangleIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

// 8. Play (Resume / Start)
export const PlayIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);
```

### 4.3 Proposed Implementation Reference for `ExamDetailScreen.tsx`

```tsx
import React, { useState } from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';
import { AppHeader } from '../components/layout/AppHeader';
import { DebugExamSetup } from '../components/ui/DebugExamSetup';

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

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({
  exam,
  questions = [],
  activeSession,
  onResumeExam,
  onDiscardSession,
  onStartExam,
  onReturnHub,
  isAdmin = false,
  onStartDebugExam,
}) => {
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);

  // Custom Mode State
  const defaultCount = exam.officialConfig?.questionCount || 40;
  const [customTopic, setCustomTopic] = useState('all');
  const [customCount, setCustomCount] = useState(String(defaultCount));
  const [customMode, setCustomMode] = useState<'study' | 'official'>('study');

  const { total: availableTotal, byTopic } = computeExamTopicCounts(questions, exam);
  const officialCount = exam.officialConfig.questionCount;
  const officialTimeLimit = exam.officialConfig.timeLimitMinutes;

  // Active session detection for this specific exam
  const hasActiveSession = Boolean(
    activeSession &&
    activeSession.config?.certification &&
    activeSession.config.certification.trim().toUpperCase() === exam.id.trim().toUpperCase()
  );

  const answeredCount = activeSession ? Object.keys(activeSession.userAnswers || {}).length : 0;
  const sessionTotal = activeSession ? activeSession.questions.length : 0;
  const percent = sessionTotal > 0 ? Math.round((answeredCount / sessionTotal) * 100) : 0;
  const flaggedCount = activeSession?.flaggedIndices?.length || 0;
  const minutesSpent = Math.floor(Math.max(0, activeSession?.timeSpent || 0) / 60);
  const secondsSpent = Math.max(0, activeSession?.timeSpent || 0) % 60;
  const formattedTime = `${String(minutesSpent).padStart(2, '0')}:${String(secondsSpent).padStart(2, '0')}`;

  return (
    <div className="flex flex-col min-h-screen bg-bg text-text-primary">
      <AppHeader currentTab="simulados" onNavigateSimulados={onReturnHub} />

      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-20">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <button
            type="button"
            onClick={onReturnHub}
            data-testid="return-to-hub-btn"
            className="font-mono text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer py-1.5 px-3 bg-surface border border-border rounded-card hover:bg-surface-secondary"
          >
            <span>←</span>
            <span>Voltar para Simulados</span>
          </button>
        </div>

        {/* Active Session Alert Banner (R4) */}
        {hasActiveSession && activeSession && (
          <div
            data-testid="resumption-card"
            className="bg-surface border-2 border-border-strong rounded-card p-5 md:p-6 mb-8 shadow-sm flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-surface-secondary border border-border-strong rounded-badge text-text-primary uppercase tracking-wider">
                  {exam.badge || exam.id}
                </span>
                <span className="font-mono text-xs font-semibold text-text-secondary uppercase">
                  {activeSession.config.mode === 'study' ? 'MODO PRÁTICA' : 'MODO SIMULADO'}
                </span>
                <span className="font-mono text-[10px] font-semibold text-review-text px-2 py-0.5 bg-review-tint rounded-badge uppercase tracking-wider">
                  SESSÃO PAUSADA
                </span>
              </div>

              <div className="flex items-center gap-4 font-mono text-xs text-text-secondary tabular-nums">
                <span>Tempo decorrido: <strong className="text-text-primary font-semibold">{formattedTime}</strong></span>
                {flaggedCount > 0 && (
                  <span>Para Revisão: <strong className="text-review-text font-semibold">{flaggedCount}</strong></span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center font-mono text-xs text-text-secondary">
                <span>Progresso da tentativa em andamento:</span>
                <strong className="text-text-primary tabular-nums">
                  {answeredCount} de {sessionTotal} questões respondidas ({percent}%)
                </strong>
              </div>
              <div className="h-2 w-full bg-surface-secondary border border-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-primary transition-all duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onResumeExam}
                  data-testid="resume-exam-btn"
                  className="py-2.5 px-5 bg-text-primary text-bg font-sans text-xs sm:text-sm font-semibold rounded-card hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <svg className="w-4 h-4 text-bg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Retomar Simulado Pausado</span>
                </button>

                <button
                  type="button"
                  onClick={onDiscardSession}
                  data-testid="discard-session-btn"
                  className="py-2.5 px-3 font-sans text-xs text-text-secondary hover:text-incorrect-text transition-colors cursor-pointer"
                >
                  Descartar sessão
                </button>
              </div>

              <span className="font-sans text-xs text-text-tertiary">
                Sua posição e respostas estão salvas com segurança.
              </span>
            </div>
          </div>
        )}

        {/* Hero Header */}
        <div className="border-b border-border pb-8 mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              {exam.provider}
            </span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary uppercase">
              {exam.badge}
            </span>
          </div>

          <h1 className="font-sans text-2xl md:text-3xl font-bold text-text-primary mb-3">
            {exam.title}
          </h1>

          <p className="font-sans text-sm md:text-base text-text-secondary max-w-[800px] leading-relaxed mb-6">
            {exam.description}
          </p>

          {/* Metadata Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-surface border border-border rounded-card">
            <div className="flex flex-col">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {officialCount}
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Questões Oficiais
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {officialTimeLimit} min
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Tempo do Exame
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {availableTotal}
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Banco Disponível
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-4">
              <span className="font-mono text-xl font-bold text-correct-text tabular-nums">
                700/1000
              </span>
              <span className="font-mono text-[11px] text-text-tertiary tracking-wider uppercase">
                Pontuação de Corte
              </span>
            </div>
          </div>
        </div>

        {/* Official Domains Breakdown */}
        {exam.topics.length > 0 && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs font-semibold tracking-wider text-text-tertiary uppercase">
                DOMÍNIOS OFICIAIS & DISTRIBUIÇÃO DO EXAME
              </span>
              <span className="font-mono text-xs text-text-tertiary">
                {exam.topics.length} Domínios Avaliados
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {exam.topics.map((t) => {
                const count = byTopic[t.id] ?? 0;
                const weightPercent = Math.round(t.officialWeight * 100);
                return (
                  <div
                    key={t.id}
                    className="p-4 bg-surface border border-border rounded-card hover:border-border-strong transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-sans text-sm font-semibold text-text-primary leading-snug">
                        {t.label}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-primary shrink-0 tabular-nums">
                        {weightPercent}%
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-2 border-t border-border/60">
                      <div className="flex justify-between items-center font-mono text-[11px] text-text-secondary">
                        <span>Peso oficial no exame:</span>
                        <strong className="text-text-primary tabular-nums">{count} questões no banco</strong>
                      </div>
                      <div className="h-1.5 w-full bg-surface-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-text-secondary"
                          style={{ width: `${Math.min(100, weightPercent * 2)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Execution Modes Selection */}
        <div className="mb-10">
          <div className="font-mono text-xs font-semibold tracking-wider text-text-tertiary uppercase mb-4">
            MODOS DE EXECUÇÃO DISPONÍVEIS
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Modo Simulado Oficial */}
            <div className="bg-surface border-2 border-border-strong rounded-card p-6 flex flex-col justify-between shadow-sm relative">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-text-primary text-bg rounded-badge uppercase tracking-wider">
                    PADRÃO OFICIAL
                  </span>
                  <span className="font-mono text-xs text-text-secondary tabular-nums">
                    {officialTimeLimit} min
                  </span>
                </div>

                <h3 className="font-sans text-lg font-semibold text-text-primary mb-2">
                  Modo Simulado Oficial
                </h3>

                <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                  Experiência idêntica ao exame de certificação real. Tempo cronometrado com contagem regressiva, número oficial de questões e gabarito apenas após finalizar.
                </p>

                <ul className="font-mono text-xs text-text-secondary space-y-1.5 mb-6">
                  <li className="flex items-center gap-2">
                    <span className="text-correct-text">✔</span>
                    <span>{officialCount} questões ponderadas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-correct-text">✔</span>
                    <span>Cronômetro oficial de {officialTimeLimit} min</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-text-tertiary">🔒</span>
                    <span>Gabarito e score no final</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                data-testid="start-official-mode-btn"
                onClick={() =>
                  onStartExam({
                    mode: 'official',
                    timeLimitMinutes: officialTimeLimit,
                    certification: exam.id,
                    count: officialCount,
                  })
                }
                className="w-full py-2.5 px-4 bg-text-primary text-bg font-sans text-xs font-semibold rounded-card hover:opacity-90 transition-opacity cursor-pointer text-center"
              >
                Iniciar Modo Oficial ({officialCount}Q)
              </button>
            </div>

            {/* 2. Modo Prática / Estudo */}
            <div className="bg-surface border border-border rounded-card p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-review-tint border border-review-text text-review-text rounded-badge uppercase tracking-wider">
                    ESTUDO GUIADO
                  </span>
                  <span className="font-mono text-xs text-text-secondary">
                    Sem tempo
                  </span>
                </div>

                <h3 className="font-sans text-lg font-semibold text-text-primary mb-2">
                  Modo Prática / Estudo
                </h3>

                <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                  Treinamento focado no aprendizado contínuo. Responda no seu ritmo, valide cada alternativa na hora e consulte a fundamentação teórica de cada questão.
                </p>

                <ul className="font-mono text-xs text-text-secondary space-y-1.5 mb-6">
                  <li className="flex items-center gap-2">
                    <span className="text-correct-text">✔</span>
                    <span>Feedback e gabarito imediato</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-correct-text">✔</span>
                    <span>Explicações oficiais detalhadas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-correct-text">✔</span>
                    <span>Sem limite de tempo rígido</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                data-testid="start-study-mode-btn"
                onClick={() =>
                  onStartExam({
                    mode: 'study',
                    timeLimitMinutes: 0,
                    certification: exam.id,
                    count: officialCount,
                  })
                }
                className="w-full py-2.5 px-4 bg-surface-secondary border border-border-strong text-text-primary font-sans text-xs font-semibold rounded-card hover:bg-text-primary hover:text-bg transition-colors cursor-pointer text-center"
              >
                Iniciar Modo Prática
              </button>
            </div>

            {/* 3. Modo Personalizado (Inline Setup) */}
            <div className="bg-surface border border-border rounded-card p-6 flex flex-col justify-between hover:border-border-strong transition-colors">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-surface-secondary border border-border rounded-badge text-text-secondary uppercase tracking-wider">
                    PERSONALIZADO
                  </span>
                  <span className="font-mono text-xs text-text-secondary">
                    Filtro Livre
                  </span>
                </div>

                <h3 className="font-sans text-lg font-semibold text-text-primary mb-2">
                  Modo Personalizado
                </h3>

                <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
                  Configure o escopo desejado: selecione um domínio específico para fechar lacunas de conhecimento e ajuste o volume de questões.
                </p>

                {/* Inline Controls */}
                <div className="space-y-3 mb-6">
                  <div>
                    <label htmlFor="detail-custom-topic" className="block font-mono text-[11px] text-text-tertiary mb-1">
                      DOMÍNIO ESPECÍFICO:
                    </label>
                    <select
                      id="detail-custom-topic"
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                    >
                      <option value="all">Todos os Domínios (Equilibrado)</option>
                      {exam.topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label} ({byTopic[t.id] ?? 0}Q)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="detail-custom-count" className="block font-mono text-[11px] text-text-tertiary mb-1">
                      VOLUME DE QUESTÕES:
                    </label>
                    <select
                      id="detail-custom-count"
                      value={customCount}
                      onChange={(e) => setCustomCount(e.target.value)}
                      className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                    >
                      <option value="15">15 Questões (Rápido)</option>
                      <option value="30">30 Questões (Médio)</option>
                      <option value={String(defaultCount)}>{defaultCount} Questões (Padrão)</option>
                      <option value="all">Todas as Questões do Domínio</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="detail-custom-mode" className="block font-mono text-[11px] text-text-tertiary mb-1">
                      FEEDBACK:
                    </label>
                    <select
                      id="detail-custom-mode"
                      value={customMode}
                      onChange={(e) => setCustomMode(e.target.value as 'study' | 'official')}
                      className="w-full p-2 font-sans text-xs bg-surface-secondary border border-border rounded-card text-text-primary outline-none cursor-pointer"
                    >
                      <option value="study">Prática (Gabarito Imediato)</option>
                      <option value="official">Simulado (Gabarito no Final)</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="start-custom-mode-btn"
                onClick={() => {
                  const resolvedCount = customCount === 'all' ? 9999 : parseInt(customCount, 10);
                  const isTimed = customMode === 'official';
                  onStartExam({
                    mode: customMode,
                    timeLimitMinutes: isTimed ? Math.round((resolvedCount / officialCount) * officialTimeLimit) : 0,
                    topic: customTopic === 'all' ? null : customTopic,
                    count: resolvedCount,
                    certification: exam.id,
                  });
                }}
                className="w-full py-2.5 px-4 bg-surface-secondary border border-border-strong text-text-primary font-sans text-xs font-semibold rounded-card hover:bg-text-primary hover:text-bg transition-colors cursor-pointer text-center"
              >
                Iniciar Personalizado
              </button>
            </div>
          </div>
        </div>

        {/* Optional Admin Debug Trigger */}
        {isAdmin && (
          <div className="p-4 bg-surface border border-dashed border-border-strong rounded-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-base">🐛</span>
              <div>
                <span className="font-mono text-xs font-bold text-text-primary block">
                  Painel de Inspeção & Debug (Administrador)
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Execute questões não sanitizadas com gabaritos expostos e flags de auditoria técnica.
                </span>
              </div>
            </div>

            <button
              type="button"
              data-testid="start-debug-exam-btn"
              onClick={() => setIsDebugModalOpen(true)}
              className="py-2 px-4 font-mono text-xs font-semibold bg-surface-secondary border border-border-strong text-text-primary hover:bg-text-primary hover:text-bg rounded-card transition-colors shrink-0 cursor-pointer"
            >
              Abrir Setup de Debug ({exam.badge})
            </button>
          </div>
        )}
      </main>

      {/* Admin Debug Exam Setup Modal */}
      {isAdmin && isDebugModalOpen && (
        <DebugExamSetup
          isOpen={isDebugModalOpen}
          onClose={() => setIsDebugModalOpen(false)}
          allQuestions={
            questions.filter(
              (q) => (q.certification || '').toUpperCase() === exam.id.toUpperCase()
            )
          }
          onStartExam={(selectedQuestions, config) => {
            setIsDebugModalOpen(false);
            if (onStartDebugExam) {
              onStartDebugExam(selectedQuestions, {
                ...config,
                certification: exam.id,
              });
            } else {
              onStartExam({
                ...config,
                certification: exam.id,
              });
            }
          }}
        />
      )}
    </div>
  );
};
```

---

## 5. Verification Method

To independently verify all findings and validate future implementations:

1. **Verify No `lucide-react` import trap**:
   - Inspect `apps/web/package.json` to verify dependencies.
   - Run:
     ```bash
     grep -rn "lucide-react" apps/web/
     ```
     Expected result: 0 occurrences. If any code imports from `lucide-react`, `npm run build` will fail with missing module errors.

2. **Verify TypeScript Compilation and Production Build**:
   ```bash
   npm run build
   ```
   Validates `@zenith-cert/shared`, `@zenith-cert/web`, and `functions`.

3. **Verify Vitest Unit & Integration Test Suites**:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
   Ensures all test suites pass with 100% success.

4. **Verify Design Token Compliance**:
   - Check that all background, surface, text, and border classes use semantic Tailwind tokens (`bg-bg`, `bg-surface`, `bg-surface-secondary`, `text-text-primary`, `text-text-secondary`, `text-text-tertiary`, `border-border`, `border-border-strong`).
   - Toggle system dark mode / `.dark` class to ensure full automated contrast adaptation without hardcoded colors.
