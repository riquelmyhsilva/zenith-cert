# Handoff Report: Investigation of `apps/web/src/components/ui/ExamCard.tsx` (Milestone 1)

## 1. Observation

### 1.1 Existing Component Implementation
File: `apps/web/src/components/ui/ExamCard.tsx` (Total lines: 180)

#### Props Interface (Lines 9–16):
```tsx
export interface ExamCardProps {
  exam: ExamDefinition;
  questions?: Question[];
  onStartExam?: (config: ExamConfig) => void;
  onCustomize?: (exam: ExamDefinition) => void;
  isAdmin?: boolean;
  onOpenDebug?: (exam: ExamDefinition) => void;
}
```

#### Coming Soon Branch (Lines 26–48):
```tsx
  if (exam.status === 'coming_soon') {
    return (
      <div
        data-testid={`exam-card-${exam.id.toLowerCase()}`}
        className="bg-surface-secondary border border-border rounded-card p-5 opacity-70 flex flex-col justify-between"
      >
        <div>
          <div className="font-mono text-xs font-semibold text-text-secondary mb-1">
            {exam.badge}
          </div>
          <h3 className="font-sans text-sm font-semibold text-text-primary mb-1">
            {exam.title}
          </h3>
          <p className="font-sans text-xs text-text-secondary leading-relaxed">
            {exam.description}
          </p>
        </div>
        <span className="font-mono text-[10px] font-semibold text-text-tertiary mt-4 pt-2 border-t border-dashed border-border uppercase">
          EM PREPARAÇÃO
        </span>
      </div>
    );
  }
```

#### Active Exam Branch (Lines 50–178):
- Calculates dynamic topic breakdown and counts:
  ```tsx
  const { total, byTopic } = computeExamTopicCounts(questions, exam);
  const questionCount = exam.officialConfig.questionCount;
  const timeLimit = exam.officialConfig.timeLimitMinutes;
  ```
- Renders an outer non-clickable container:
  ```tsx
  <div
    data-testid={`exam-card-${exam.id.toLowerCase()}`}
    className="bg-surface border border-border rounded-card p-6 flex flex-col hover:border-border-strong transition-colors h-full"
  >
  ```
- Renders full topic breakdown chips (Lines 79–95) in a 2-column grid.
- Renders 5 direct action buttons in the card footer (Lines 98–176):
  1. `start-official-exam-btn-${exam.id.toLowerCase()}` (Lines 99–113)
  2. `start-study-exam-btn-${exam.id.toLowerCase()}` (Lines 116–131)
  3. `customize-exam-btn-${exam.id.toLowerCase()}` (Lines 133–140)
  4. `start-full-exam-btn-${exam.id.toLowerCase()}` (Lines 142–155)
  5. `start-debug-exam-btn` / `start-debug-exam-btn-${exam.id.toLowerCase()}` (Lines 158–175)

### 1.2 Callers in Codebase
1. `apps/web/src/screens/HubScreen.tsx` (Lines 305–320 and 331–333):
   - Active exams mapped to `<ExamCard ... onStartExam={onStartExam} onCustomize={...} isAdmin={isAdmin} onOpenDebug={...} />`.
   - Coming soon exams mapped to `<ExamCard key={exam.id} exam={exam} />`.
2. `apps/web/src/test/exam-card.test.tsx`:
   - Line 54: `screen.getByTestId('start-official-exam-btn-dp-700')`
   - Line 65: `screen.getByTestId('start-study-exam-btn-dp-700')`
   - Line 76: `screen.getByTestId('customize-exam-btn-dp-700')`
   - Line 81: `screen.getByTestId('start-full-exam-btn-dp-700')`
   - Line 88: `render(<ExamCard exam={az900} />)` asserting "EM PREPARAÇÃO"
3. `apps/web/src/test/admin-debug-exam.test.tsx` (Lines 105–148):
   - Tests `<HubScreen isAdmin={true} ... />` expecting `getByTestId('start-debug-exam-btn')` to exist and trigger `DebugExamSetup`.

### 1.3 Baseline Test Execution
Command: `npm run test --workspace=@zenith-cert/web`
Result:
- 30 test files passed (30/30)
- 231 tests passed (231/231)
- 0 failures

---

## 2. Logic Chain

1. **Direct Action Buttons Removal**:
   - `ORIGINAL_REQUEST.md` § R1 mandates: "A tela de Simulados deve apresentar uma grade limpa e moderna dos exames (ativos e em preparação) sem botões de início imediato ou modais diretos nos cards."
   - `SCOPE.md` Item 1 requires removing:
     - `start-official-exam-btn-*`
     - `start-study-exam-btn-*`
     - `customize-exam-btn-*`
     - `start-full-exam-btn-*`
     - `start-debug-exam-btn*`
   - Removing all 5 action buttons completely removes action execution logic and mode configuration modals from `ExamCard`, which are now deferred to the dedicated screen (`ExamDetailScreen.tsx` in Milestone 2).

2. **Clean Interactive Visual Card Structure**:
   - For active exams (`DP-900`, `DP-700`, `DP-600`):
     - Container must be interactive: `role="button"`, `tabIndex={0}`, `cursor-pointer`, `onClick={() => onSelectExam?.(exam)}`, plus keyboard navigation (`Enter` / `Space`).
     - Must carry `data-testid={`exam-card-${exam.id.toLowerCase()}`}`.
     - Visual elements:
       - Header: Provider uppercase tag (`exam.provider`), Badge chip (`exam.badge`), Status badge (`ATIVO`).
       - Body: Title (`exam.title`), Description (`exam.description`).
       - Metadata pills:
         - Estimated official duration (e.g. `⏱️ ${timeLimit} min`)
         - Official question count (e.g. `📝 ${questionCount}Q oficial`)
         - Available bank count if questions loaded (e.g. `📚 ${total}Q no banco`)
         - Domains/topics count (e.g. `🎯 ${exam.topics.length} domínios`)
       - Footer visual affordance: "Configurar simulado →" with hover transition.
   - For coming soon exams (`AZ-900`, `AI-900`):
     - Non-clickable: no `onSelectExam` callback, `cursor-default`, `opacity-70`.
     - Preserves `data-testid={`exam-card-${exam.id.toLowerCase()}`}`.
     - Preserves "EM PREPARAÇÃO" uppercase badge.

3. **Props Contract Update**:
   - Primary contract:
     ```tsx
     export interface ExamCardProps {
       exam: ExamDefinition;
       questions?: Question[];
       onSelectExam?: (exam: ExamDefinition) => void;
       // Optional backwards-compatibility props (no-op in new card)
       onStartExam?: (config: ExamConfig) => void;
       onCustomize?: (exam: ExamDefinition) => void;
       isAdmin?: boolean;
       onOpenDebug?: (exam: ExamDefinition) => void;
     }
     ```

4. **Integration with `HubScreen.tsx` & Test Protection**:
   - `HubScreenProps` needs `onSelectExam?: (exam: ExamDefinition) => void`.
   - `HubScreen` passes `onSelectExam={onSelectExam}` to `<ExamCard />`.
   - Crucial finding: `apps/web/src/test/admin-debug-exam.test.tsx` expects `<HubScreen isAdmin={true} ... />` to render `data-testid="start-debug-exam-btn"`. Because `start-debug-exam-btn` is removed from `ExamCard`, `HubScreen` must host an Admin banner / button when `isAdmin={true}` (or adjacent to the exams grid) with `data-testid="start-debug-exam-btn"` to prevent regressing existing admin tests.

5. **Test Updates in `apps/web/src/test/exam-card.test.tsx`**:
   - Replace assertions on removed buttons (`start-official-exam-btn-dp-700`, etc.) with:
     - Assertion that clicking `screen.getByTestId('exam-card-dp-700')` calls `onSelectExam(dp700)`.
     - Assertion that `screen.queryByTestId('start-official-exam-btn-dp-700')` is null.
     - Assertion that coming soon card `screen.getByTestId('exam-card-az-900')` shows "EM PREPARAÇÃO" and clicking it does not call `onSelectExam`.

---

## 3. Caveats

- **No immediate action buttons**: Any user who previously started an exam directly in one click from the card will now go through the dedicated exam configuration screen (`ExamDetailScreen`, M2).
- **Admin Debug Entry**: Removing `start-debug-exam-btn` from `ExamCard` requires `HubScreen` to expose `start-debug-exam-btn` conditionally when `isAdmin` is true to satisfy `apps/web/src/test/admin-debug-exam.test.tsx`. In M2/M3, admin debug can additionally be integrated into `ExamDetailScreen`.
- **Topic Breakdown Depth**: Detailed topic domain percentages and individual topic question counts belong in `ExamDetailScreen` (M2). The card in Hub retains summary metric pills to maintain a clean visual grid.

---

## 4. Conclusion & Recommended Implementation Plan

### 4.1 Recommended `ExamCard.tsx` Code
```tsx
import React from 'react';
import {
  type ExamDefinition,
  type ExamConfig,
  type Question,
  computeExamTopicCounts,
} from '@zenith-cert/shared';

export interface ExamCardProps {
  exam: ExamDefinition;
  questions?: Question[];
  onSelectExam?: (exam: ExamDefinition) => void;
  // Optional legacy props maintained for compatibility
  onStartExam?: (config: ExamConfig) => void;
  onCustomize?: (exam: ExamDefinition) => void;
  isAdmin?: boolean;
  onOpenDebug?: (exam: ExamDefinition) => void;
}

export const ExamCard: React.FC<ExamCardProps> = ({
  exam,
  questions = [],
  onSelectExam,
}) => {
  if (exam.status === 'coming_soon') {
    return (
      <div
        data-testid={`exam-card-${exam.id.toLowerCase()}`}
        className="bg-surface-secondary border border-border rounded-card p-6 opacity-70 flex flex-col justify-between select-none cursor-default"
      >
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-surface border border-border rounded-badge text-text-secondary">
              {exam.badge}
            </span>
            <span className="font-mono text-[10px] text-text-tertiary uppercase tracking-wider">
              {exam.provider}
            </span>
          </div>
          <h3 className="font-sans text-base font-semibold text-text-primary mb-2">
            {exam.title}
          </h3>
          <p className="font-sans text-xs text-text-secondary leading-relaxed mb-4">
            {exam.description}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-dashed border-border flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-text-tertiary uppercase tracking-wider">
            EM PREPARAÇÃO
          </span>
          <span className="font-sans text-xs text-text-tertiary">
            Em breve
          </span>
        </div>
      </div>
    );
  }

  // Active Exam Card
  const { total } = computeExamTopicCounts(questions, exam);
  const questionCount = exam.officialConfig.questionCount;
  const timeLimit = exam.officialConfig.timeLimitMinutes;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectExam?.(exam);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid={`exam-card-${exam.id.toLowerCase()}`}
      onClick={() => onSelectExam?.(exam)}
      onKeyDown={handleKeyDown}
      className="group bg-surface border border-border rounded-card p-6 flex flex-col hover:border-border-strong hover:shadow-md transition-all h-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-text-primary/20"
      aria-label={`Selecionar simulado ${exam.title} (${exam.badge})`}
    >
      {/* Header: Badge, Provider, Status */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold px-2.5 py-1 bg-surface-secondary border border-border rounded-badge text-text-primary group-hover:border-border-strong transition-colors">
            {exam.badge}
          </span>
          <span className="font-mono text-[11px] text-text-tertiary uppercase tracking-wider">
            {exam.provider}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          ATIVO
        </span>
      </div>

      {/* Title */}
      <h2 className="font-sans text-lg font-semibold text-text-primary group-hover:text-primary transition-colors mb-2">
        {exam.title}
      </h2>

      {/* Description */}
      <p className="font-sans text-sm text-text-secondary leading-relaxed mb-5 flex-1 line-clamp-3">
        {exam.description}
      </p>

      {/* Metric Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-4 pt-3 border-t border-border/50 text-text-secondary text-xs">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          <span>⏱️</span> {timeLimit} min
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          <span>📝</span> {questionCount}Q oficial
        </span>
        {total > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
            <span>📚</span> {total}Q no banco
          </span>
        )}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-secondary border border-border rounded-card font-mono text-[11px]">
          <span>🎯</span> {exam.topics.length} domínios
        </span>
      </div>

      {/* Action Prompt (Interactive Card Indicator) */}
      <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-xs text-text-tertiary group-hover:text-text-primary transition-colors">
        <span className="font-sans font-medium">Configurar simulado</span>
        <span className="font-mono text-sm group-hover:translate-x-1 transition-transform">→</span>
      </div>
    </div>
  );
};
```

### 4.2 Recommended Test Refactoring (`apps/web/src/test/exam-card.test.tsx`)
```tsx
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamCard } from '../components/ui/ExamCard';
import { getExamDefinition, type Question } from '@zenith-cert/shared';

describe('ExamCard Component', () => {
  const mockDp700Questions: Question[] = [
    {
      id: 'dp700-1',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Test Fabric 1',
      explanation: 'Explanation 1',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'dp700-2',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Monitor and optimize data analytics solutions',
      questionText: 'Test Fabric 2',
      explanation: 'Explanation 2',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
  ];

  it('renders active DP-700 card as clean clickable card and invokes onSelectExam', () => {
    const dp700 = getExamDefinition('DP-700')!;
    const onSelectExam = vi.fn();

    render(
      <ExamCard
        exam={dp700}
        questions={mockDp700Questions}
        onSelectExam={onSelectExam}
      />
    );

    // Header & metadata
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    expect(screen.getByText('MICROSOFT FABRIC')).toBeInTheDocument();
    expect(screen.getByText('DP-700')).toBeInTheDocument();
    expect(screen.getByText('ATIVO')).toBeInTheDocument();

    // Metric pills
    expect(screen.getByText(/90 min/i)).toBeInTheDocument();
    expect(screen.getByText(/45Q oficial/i)).toBeInTheDocument();
    expect(screen.getByText(/2Q no banco/i)).toBeInTheDocument();
    expect(screen.getByText('Configurar simulado')).toBeInTheDocument();

    // Verify removed direct action buttons are absent
    expect(screen.queryByTestId('start-official-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-study-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('customize-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-full-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull();

    // Verify click on card triggers onSelectExam
    const card = screen.getByTestId('exam-card-dp-700');
    expect(card).toHaveClass('cursor-pointer');
    fireEvent.click(card);
    expect(onSelectExam).toHaveBeenCalledTimes(1);
    expect(onSelectExam).toHaveBeenCalledWith(dp700);

    // Verify keyboard navigation (Enter key)
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onSelectExam).toHaveBeenCalledTimes(2);
  });

  it('renders coming_soon AZ-900 card with EM PREPARAÇÃO badge and is non-clickable', () => {
    const az900 = getExamDefinition('AZ-900')!;
    const onSelectExam = vi.fn();

    render(<ExamCard exam={az900} onSelectExam={onSelectExam} />);

    expect(screen.getByText('Azure Fundamentals')).toBeInTheDocument();
    expect(screen.getByText('EM PREPARAÇÃO')).toBeInTheDocument();
    expect(screen.getByText('Em breve')).toBeInTheDocument();

    const card = screen.getByTestId('exam-card-az-900');
    expect(card).not.toHaveClass('cursor-pointer');
    fireEvent.click(card);
    expect(onSelectExam).not.toHaveBeenCalled();

    // No action buttons
    expect(screen.queryByTestId('start-official-exam-btn-az-900')).toBeNull();
  });
});
```

---

## 5. Verification Method

To independently verify after implementation:
1. Run component test suite:
   ```bash
   npm run test --workspace=@zenith-cert/web -- src/test/exam-card.test.tsx
   ```
2. Run full web test suite:
   ```bash
   npm run test --workspace=@zenith-cert/web
   ```
3. Run project-wide TypeScript build check:
   ```bash
   npm run build
   ```
4. Invalidation conditions:
   - Any test expecting direct buttons on `ExamCard` fails.
   - Active card does not call `onSelectExam(exam)` on click or keyboard press.
   - Coming soon card triggers `onSelectExam` on click.
   - `admin-debug-exam.test.tsx` fails due to missing debug trigger on `HubScreen`.
