import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamScreen } from '../screens/ExamScreen';
import { ReviewCard } from '../components/review/ReviewCard';
import { QuestionResultItem } from '../components/results/QuestionResultItem';
import { QuestionEditorModal } from '../components/ui/QuestionEditorModal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SingleChoiceQuestion, ReviewItem, ExamConfig } from '@zenith-cert/shared';
import fs from 'fs';
import path from 'path';

// Mock Firebase
vi.mock('../lib/firebase', () => ({
  auth: {
    currentUser: { uid: 'test-user', email: 'test@zenith.com' },
  },
  db: {},
  storage: {},
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'test-user', email: 'test@zenith.com', emailVerified: true },
    loading: false,
    isAdmin: true,
  }),
}));

vi.mock('../lib/questionService', () => ({
  updateQuestionData: vi.fn().mockResolvedValue(undefined),
  getQuestionById: vi.fn().mockResolvedValue(null),
}));

describe('Question Explanation Line Break & Formatting Suite', () => {
  const multilineExplanation =
    'Statement 1: Yes. PaaS database offerings in Azure include built-in high availability. The platform maintains replicas and performs automatic failover without requiring the user to configure or manage the underlying infrastructure.\n\nStatement 2: Yes. PaaS database offerings provide configurable scaling options. Users can adjust compute and storage resources, such as service tier, vCores, or DTUs, to match workload demand.\n\nStatement 3: Yes. PaaS database offerings reduce the administrative overhead for managing hardware. Microsoft manages the physical servers, storage, networking, and the underlying platform, so the user does not provision or maintain hardware.';

  const singleLineExplanation = 'Azure SQL Database é PaaS relacional gerenciado.';

  const mockQuestionMultiline: SingleChoiceQuestion = {
    id: 'q-multi',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'For each of the following statements, select Yes if the statement is true.',
    sourceQuestionNumber: 74,
    explanation: multilineExplanation,
    options: [
      { id: 'opt-a', text: 'Option A' },
      { id: 'opt-b', text: 'Option B' },
    ],
    correctAnswers: ['opt-a'],
  };

  const mockQuestionSingleLine: SingleChoiceQuestion = {
    id: 'q-single',
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    questionText: 'Pergunta com explicação em linha única.',
    sourceQuestionNumber: 1,
    explanation: singleLineExplanation,
    options: [
      { id: 'opt-a', text: 'Option A' },
      { id: 'opt-b', text: 'Option B' },
    ],
    correctAnswers: ['opt-a'],
  };

  const studyConfig: ExamConfig = {
    mode: 'study',
    timeLimitMinutes: 0,
    count: 1,
    certification: 'DP-900',
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  describe('1. ExamScreen (Study Mode Card)', () => {
    it('renders explanation with whitespace-pre-line in "Resposta Correta" state when user answers correctly', async () => {
      render(
        <ExamScreen
          questions={[mockQuestionMultiline]}
          config={studyConfig}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      // Select correct option 'opt-a'
      fireEvent.click(screen.getByText('Option A'));

      // Click "Verificar resposta"
      const checkBtn = screen.getByRole('button', { name: /verificar resposta/i });
      fireEvent.click(checkBtn);

      // Feedback header must be "Resposta Correta"
      expect(screen.getByText('Resposta Correta')).toBeInTheDocument();

      // Explanation container must have whitespace-pre-line and preserve text
      const explanationEl = screen.getByTestId('study-mode-explanation');
      expect(explanationEl).toBeInTheDocument();
      expect(explanationEl.className).toContain('whitespace-pre-line');
      expect(explanationEl.textContent).toContain('Statement 1: Yes.');
      expect(explanationEl.textContent).toContain('Statement 2: Yes.');
      expect(explanationEl.textContent).toContain('Statement 3: Yes.');
    });

    it('renders explanation with whitespace-pre-line in "Resposta Incorreta" state when user answers incorrectly', async () => {
      render(
        <ExamScreen
          questions={[mockQuestionMultiline]}
          config={studyConfig}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      // Select incorrect option 'opt-b'
      fireEvent.click(screen.getByText('Option B'));

      // Click "Verificar resposta"
      const checkBtn = screen.getByRole('button', { name: /verificar resposta/i });
      fireEvent.click(checkBtn);

      // Feedback header must be "Resposta Incorreta"
      expect(screen.getByText('Resposta Incorreta')).toBeInTheDocument();

      // Explanation container must have whitespace-pre-line
      const explanationEl = screen.getByTestId('study-mode-explanation');
      expect(explanationEl).toBeInTheDocument();
      expect(explanationEl.className).toContain('whitespace-pre-line');
      expect(explanationEl.textContent).toContain('Statement 1: Yes.');
    });

    it('renders single-line explanation without alteration', async () => {
      render(
        <ExamScreen
          questions={[mockQuestionSingleLine]}
          config={studyConfig}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      fireEvent.click(screen.getByText('Option A'));
      fireEvent.click(screen.getByRole('button', { name: /verificar resposta/i }));

      const explanationEl = screen.getByTestId('study-mode-explanation');
      expect(explanationEl).toBeInTheDocument();
      expect(explanationEl.className).toContain('whitespace-pre-line');
      expect(explanationEl.textContent).toBe(singleLineExplanation);
    });
  });

  describe('2. ReviewCard Component', () => {
    it('renders multiline explanation with whitespace-pre-line when expanded', () => {
      const reviewItem: ReviewItem = {
        userId: 'test-user',
        questionId: 'q-multi',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: mockQuestionMultiline.questionText,
        questionType: 'single_choice',
        status: 'pending',
        flaggedAt: '2026-09-30T12:00:00Z',
        questionSnapshot: mockQuestionMultiline,
      };

      render(
        <ReviewCard
          item={reviewItem}
          itemNumber={1}
          onUnflag={vi.fn().mockResolvedValue(undefined)}
          onToggleStatus={vi.fn().mockResolvedValue(undefined)}
          onSubmitAnswer={vi.fn().mockResolvedValue(undefined)}
        />
      );

      // Click toggle explanation
      const toggleBtn = screen.getByTestId('toggle-explanation-btn-q-multi');
      fireEvent.click(toggleBtn);

      const panel = screen.getByTestId('explanation-panel-q-multi');
      expect(panel).toBeInTheDocument();

      const explanationText = panel.querySelector('.whitespace-pre-line');
      expect(explanationText).not.toBeNull();
      expect(explanationText?.textContent).toContain('Statement 1: Yes.');
      expect(explanationText?.textContent).toContain('Statement 2: Yes.');
      expect(explanationText?.textContent).toContain('Statement 3: Yes.');
    });
  });

  describe('3. QuestionResultItem Component', () => {
    it('renders multiline explanation with whitespace-pre-line when expanded', () => {
      render(
        <QuestionResultItem
          question={mockQuestionMultiline}
          questionIndex={0}
          userAnswer="opt-a"
          isFlagged={false}
          isExpanded={true}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      const explanationPanel = screen.getByText('Justificativa Pedagógica & Gabarito Oficial').closest('.bg-surface-secondary');
      expect(explanationPanel).not.toBeNull();

      const explanationP = explanationPanel?.querySelector('p');
      expect(explanationP?.className).toContain('whitespace-pre-line');
      expect(explanationP?.textContent).toContain('Statement 1: Yes.');
      expect(explanationP?.textContent).toContain('Statement 2: Yes.');
      expect(explanationP?.textContent).toContain('Statement 3: Yes.');
    });
  });

  describe('4. QuestionEditorModal Component', () => {
    it('uses a <textarea> for explanation and preserves newline characters in value and input change', () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      render(
        <QueryClientProvider client={queryClient}>
          <QuestionEditorModal
            isOpen={true}
            question={mockQuestionMultiline}
            certification="DP-900"
            onClose={vi.fn()}
          />
        </QueryClientProvider>
      );

      const textarea = screen.getByTestId('edit-explanation-input');
      expect(textarea.tagName).toBe('TEXTAREA');
      expect((textarea as HTMLTextAreaElement).value).toBe(multilineExplanation);

      // Test typing text with newlines
      const newExplanation = 'Line 1\n\nLine 2\n\nLine 3';
      fireEvent.change(textarea, { target: { value: newExplanation } });
      expect((textarea as HTMLTextAreaElement).value).toBe(newExplanation);
    });
  });

  describe('5. DP-900 JSON Dataset Verification', () => {
    it('verifies Question #74 in questions-dp900-export.json has 3 paragraphs separated by \\n\\n and valid JSON escape', () => {
      const filePath = path.resolve(__dirname, '../../../../questions-dp900-export.json');
      const raw = fs.readFileSync(filePath, 'utf-8');
      const questions = JSON.parse(raw);
      const q74 = questions.find((q: any) => q.sourceQuestionNumber === 74);

      expect(q74).toBeDefined();
      expect(q74.certification).toBe('DP-900');
      expect(typeof q74.explanation).toBe('string');

      const paragraphs = q74.explanation.split('\n\n');
      expect(paragraphs.length).toBe(3);
      expect(paragraphs[0]).toContain('Statement 1: Yes. PaaS database offerings in Azure include built-in high availability.');
      expect(paragraphs[1]).toContain('Statement 2: Yes. PaaS database offerings provide configurable scaling options.');
      expect(paragraphs[2]).toContain('Statement 3: Yes. PaaS database offerings reduce the administrative overhead for managing hardware.');

      // Check that it does not contain literal double-escaped backslash-n ('\\n')
      expect(q74.explanation).not.toContain('\\n');
    });

    it('verifies Question #74 in questions-exported-2026-08-29T21-37-25.json has 3 paragraphs separated by \\n\\n and valid JSON escape', () => {
      const filePath = path.resolve(__dirname, '../../../../questions-exported-2026-08-29T21-37-25.json');
      const raw = fs.readFileSync(filePath, 'utf-8');
      const questions = JSON.parse(raw);
      const q74 = questions.find((q: any) => q.sourceQuestionNumber === 74);

      expect(q74).toBeDefined();
      expect(q74.certification).toBe('DP-900');
      expect(typeof q74.explanation).toBe('string');

      const paragraphs = q74.explanation.split('\n\n');
      expect(paragraphs.length).toBe(3);
      expect(paragraphs[0]).toContain('Statement 1: Yes. PaaS database offerings in Azure include built-in high availability.');
      expect(paragraphs[1]).toContain('Statement 2: Yes. PaaS database offerings provide configurable scaling options.');
      expect(paragraphs[2]).toContain('Statement 3: Yes. PaaS database offerings reduce the administrative overhead for managing hardware.');

      expect(q74.explanation).not.toContain('\\n');
    });
  });
});
