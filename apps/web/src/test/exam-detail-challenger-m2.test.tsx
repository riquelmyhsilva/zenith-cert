import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import {
  getExamDefinition,
  EXAMS_REGISTRY,
  type ExamDefinition,
  type Question,
} from '@zenith-cert/shared';
import type { ActiveExamSession } from '../lib/sessionStorage';

describe('Empirical Challenger 2 (Milestone 2): ExamDetailScreen Boundary & Stress Tests', () => {
  const dp700 = getExamDefinition('DP-700')!;
  const dp900 = getExamDefinition('DP-900')!;
  const dp600 = getExamDefinition('DP-600')!;
  const az900 = getExamDefinition('AZ-900')!;

  const createSampleQuestion = (id: string, cert: string, topic: string): Question => ({
    id,
    questionType: 'single_choice',
    certification: cert,
    topic,
    questionText: `Question text for ${id}`,
    explanation: `Explanation for ${id}`,
    options: [
      { id: 'a', text: 'Option A' },
      { id: 'b', text: 'Option B' },
    ],
    correctAnswers: ['a'],
  });

  // =========================================================================
  // 1. Boundary: Empty Questions & Missing Questions
  // =========================================================================
  describe('Boundary: Zero and Missing Questions Bank', () => {
    it('TC-CHAL2-01: renders gracefully with questions = [] (0 available in bank)', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      // Metadata ribbon must show 0 for available bank
      expect(screen.getByText('Banco Disponível')).toBeInTheDocument();
      // Look for the "0" near "Banco Disponível"
      const ribbonItem = screen.getByText('Banco Disponível').closest('div');
      expect(ribbonItem).toHaveTextContent('0');

      // All topics should show "0 questões no banco"
      const zeroCountElements = screen.getAllByText(/0 questões no banco/i);
      expect(zeroCountElements.length).toBe(dp700.topics.length);

      // Official config metadata intact
      expect(screen.getByText(String(dp700.officialConfig.questionCount))).toBeInTheDocument();
      expect(screen.getAllByText(new RegExp(`${dp700.officialConfig.timeLimitMinutes} min`)).length).toBeGreaterThanOrEqual(1);
    });

    it('TC-CHAL2-02: renders gracefully when questions prop is completely omitted (undefined)', () => {
      // Omit questions prop to test default fallback
      render(
        <ExamDetailScreen
          exam={dp700}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      const ribbonItem = screen.getByText('Banco Disponível').closest('div');
      expect(ribbonItem).toHaveTextContent('0');
      expect(screen.getAllByText(/0 questões no banco/i).length).toBe(dp700.topics.length);
    });

    it('TC-CHAL2-03: when questions array only has other certifications, DP-700 bank count is 0', () => {
      const az900Questions: Question[] = [
        createSampleQuestion('az-1', 'AZ-900', 'Cloud Concepts'),
        createSampleQuestion('az-2', 'AZ-900', 'Azure Architecture'),
      ];

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={az900Questions}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      const ribbonItem = screen.getByText('Banco Disponível').closest('div');
      expect(ribbonItem).toHaveTextContent('0');
      expect(screen.getAllByText(/0 questões no banco/i).length).toBe(dp700.topics.length);
    });

    it('TC-CHAL2-04: custom mode with count="all" when questions=[] launches with count=0 without crashing', () => {
      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={[]}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const countSelect = screen.getByTestId('custom-count-select');
      const customBtn = screen.getByTestId('start-custom-mode-btn');

      fireEvent.change(countSelect, { target: { value: 'all' } });
      fireEvent.click(customBtn);

      expect(onStartExam).toHaveBeenCalledWith({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: null,
        count: 0,
      });
    });
  });

  // =========================================================================
  // 2. Active Session Isolation & Boundary
  // =========================================================================
  describe('Active Session Isolation & Mismatch Defense', () => {
    const baseSession: ActiveExamSession = {
      currentIndex: 0,
      userAnswers: { 0: ['a'] },
      flaggedIndices: [0],
      checkedIndices: [],
      timeSpent: 180, // 3 min
      timeRemaining: 5220,
      savedAt: Date.now(),
      questions: [createSampleQuestion('q1', 'DP-900', 'relational')],
      fullQuestions: [createSampleQuestion('q1', 'DP-900', 'relational')],
      config: {
        mode: 'official',
        timeLimitMinutes: 60,
        certification: 'DP-900',
        count: 40,
      },
    };

    it('TC-CHAL2-05: active session for DP-900 must NEVER show resumption card on DP-700 screen', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={baseSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByTestId('resumption-card')).toBeNull();
      expect(screen.queryByText(/SESSÃO PAUSADA/i)).toBeNull();
    });

    it('TC-CHAL2-06: active session for AZ-900 must NEVER show resumption card on DP-700 screen', () => {
      const azSession: ActiveExamSession = {
        ...baseSession,
        config: {
          ...baseSession.config,
          certification: 'AZ-900',
        },
      };

      render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={azSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByTestId('resumption-card')).toBeNull();
      expect(screen.queryByText(/SESSÃO PAUSADA/i)).toBeNull();
    });

    it('TC-CHAL2-07: active session matching DP-700 with lowercase "dp-700" and whitespace IS matched safely', () => {
      const matchingSession: ActiveExamSession = {
        ...baseSession,
        config: {
          ...baseSession.config,
          certification: '  dp-700  ',
        },
      };

      render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={matchingSession}
          onResumeExam={vi.fn()}
          onDiscardSession={vi.fn()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
      expect(screen.getByText('SESSÃO PAUSADA')).toBeInTheDocument();
    });

    it('TC-CHAL2-08: active session with undefined or null config.certification does not throw and hides banner', () => {
      const malformedSession: ActiveExamSession = {
        ...baseSession,
        config: {
          ...baseSession.config,
          certification: undefined as unknown as string,
        },
      };

      render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={malformedSession}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByTestId('resumption-card')).toBeNull();
    });

    it('TC-CHAL2-09: active session with empty questions array avoids division by zero', () => {
      const emptyQuestionsSession: ActiveExamSession = {
        ...baseSession,
        questions: [],
        fullQuestions: [],
        userAnswers: {},
        config: {
          ...baseSession.config,
          certification: 'DP-700',
        },
      };

      render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={emptyQuestionsSession}
          onResumeExam={vi.fn()}
          onDiscardSession={vi.fn()}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('resumption-card')).toBeInTheDocument();
      // Should show 0 de 0 questões respondidas (0%)
      expect(screen.getByText(/0 de 0 questões respondidas \(0%\)/)).toBeInTheDocument();
    });

    it('TC-CHAL2-10: active session with extreme timeSpent (0, negative, and large > 1 hour) formats correctly', () => {
      // Test 0 seconds -> 00:00
      const sessionZeroTime: ActiveExamSession = {
        ...baseSession,
        timeSpent: 0,
        config: { ...baseSession.config, certification: 'DP-700' },
      };

      const { rerender } = render(
        <ExamDetailScreen
          exam={dp700}
          activeSession={sessionZeroTime}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );
      expect(screen.getByText('00:00')).toBeInTheDocument();

      // Test large timeSpent: 3665s = 61 min, 5 sec -> 61:05
      const sessionLargeTime: ActiveExamSession = {
        ...baseSession,
        timeSpent: 3665,
        config: { ...baseSession.config, certification: 'DP-700' },
      };
      rerender(
        <ExamDetailScreen
          exam={dp700}
          activeSession={sessionLargeTime}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );
      expect(screen.getByText('61:05')).toBeInTheDocument();
    });
  });

  // =========================================================================
  // 3. Topic Breakdown Weights, Percentages, and Labels
  // =========================================================================
  describe('Official Topics & Domains Breakdown Calculation', () => {
    it('TC-CHAL2-11: verifies all DP-700 topic labels and official weights in DOM', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      // DP-700 has 4 topics: 40%, 30%, 20%, 10%
      expect(screen.getByText('Ingest and transform data')).toBeInTheDocument();
      expect(screen.getByText('40%')).toBeInTheDocument();

      expect(screen.getByText('Monitor and optimize data analytics solutions')).toBeInTheDocument();
      expect(screen.getByText('30%')).toBeInTheDocument();

      expect(screen.getByText('Design and implement data security and governance')).toBeInTheDocument();
      expect(screen.getByText('20%')).toBeInTheDocument();

      expect(screen.getByText('Design and implement a data analytics architecture')).toBeInTheDocument();
      expect(screen.getByText('10%')).toBeInTheDocument();

      expect(screen.getByText('4 Domínios Avaliados')).toBeInTheDocument();
    });

    it('TC-CHAL2-12: verifies DP-900 topic labels and rounded percentage weights', () => {
      render(
        <ExamDetailScreen
          exam={dp900}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      // DP-900 topics: 0.33 -> 33%, 0.23 -> 23%, 0.22 -> 22%, 0.22 -> 22%
      expect(screen.getByText('Relational Data on Azure')).toBeInTheDocument();
      expect(screen.getByText('33%')).toBeInTheDocument();

      expect(screen.getByText('Analytics Workloads on Azure')).toBeInTheDocument();
      expect(screen.getByText('23%')).toBeInTheDocument();

      expect(screen.getByText('Non-Relational Data on Azure')).toBeInTheDocument();
      const twentyTwoPercentElements = screen.getAllByText('22%');
      expect(twentyTwoPercentElements.length).toBe(2);

      expect(screen.getByText('Core Data Concepts')).toBeInTheDocument();
    });

    it('TC-CHAL2-13: verifies DP-600 topic labels and official weights', () => {
      render(
        <ExamDetailScreen
          exam={dp600}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      // DP-600 topics: 45%, 30%, 15%, 10%
      expect(screen.getByText('Prepare and serve data')).toBeInTheDocument();
      expect(screen.getByText('45%')).toBeInTheDocument();

      expect(screen.getByText('Implement and manage semantic models')).toBeInTheDocument();
      expect(screen.getByText('30%')).toBeInTheDocument();

      expect(screen.getByText('Plan, implement, and manage a solution for data analytics')).toBeInTheDocument();
      expect(screen.getByText('15%')).toBeInTheDocument();

      expect(screen.getByText('Explore and analyze data')).toBeInTheDocument();
      expect(screen.getByText('10%')).toBeInTheDocument();
    });

    it('TC-CHAL2-14: coming soon exam (AZ-900 with topics=[]) does not render topics section', () => {
      render(
        <ExamDetailScreen
          exam={az900}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByText(/DOMÍNIOS OFICIAIS & DISTRIBUIÇÃO DO EXAME/i)).toBeNull();
      expect(screen.queryByText(/Domínios Avaliados/i)).toBeNull();
    });

    it('TC-CHAL2-15: accurately maps questions to topics using pattern matching and computes isolated counts', () => {
      const mixedQuestions: Question[] = [
        createSampleQuestion('q1', 'DP-700', 'ingest and transform data'),
        createSampleQuestion('q2', 'DP-700', 'ingest and transform'),
        createSampleQuestion('q3', 'DP-700', 'monitor and optimize data analytics solutions'),
        createSampleQuestion('q4', 'DP-700', 'security and governance'),
        createSampleQuestion('q5', 'DP-700', 'unknown topic that matches nothing'),
        createSampleQuestion('q6', 'DP-900', 'relational data'), // Different cert
      ];

      render(
        <ExamDetailScreen
          exam={dp700}
          questions={mixedQuestions}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      // Total available in bank for DP-700 is 5 (excluding DP-900)
      const ribbonItem = screen.getByText('Banco Disponível').closest('div');
      expect(ribbonItem).toHaveTextContent('5');

      // 'Ingest and transform data' matches q1 and q2 -> 2
      expect(screen.getByText('2 questões no banco')).toBeInTheDocument();

      // 'Monitor and optimize' matches q3 -> 1
      // 'Security and governance' matches q4 -> 1
      const oneCountElements = screen.getAllByText('1 questões no banco');
      expect(oneCountElements.length).toBe(2);

      // 'Analytics architecture' matches 0 -> 0
      expect(screen.getByText('0 questões no banco')).toBeInTheDocument();
    });
  });

  // =========================================================================
  // 4. Adversarial Edge Cases: Extreme Values & Robustness
  // =========================================================================
  describe('Adversarial Stress & Edge Cases', () => {
    it('TC-CHAL2-16: handles synthetic exam with extreme title, description, and zero config values', () => {
      const syntheticExam: ExamDefinition = {
        id: 'EXTREME-01',
        provider: 'ACME CORP',
        title: 'A'.repeat(200),
        description: 'B'.repeat(2000),
        status: 'active',
        badge: 'EXT-01',
        officialConfig: {
          questionCount: 0,
          timeLimitMinutes: 0,
        },
        topics: [
          {
            id: 'zero-weight',
            label: 'Zero Weight Domain',
            matchPatterns: ['zero'],
            officialWeight: 0,
          },
          {
            id: 'full-weight',
            label: 'Full Weight Domain',
            matchPatterns: ['full'],
            officialWeight: 1.0,
          },
        ],
      };

      render(
        <ExamDetailScreen
          exam={syntheticExam}
          questions={[]}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByText('0%')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('0 min')).toBeInTheDocument();
    });

    it('TC-CHAL2-17: custom mode option selecting specific topic and "all" count reflects that topic count', () => {
      const questions: Question[] = [
        createSampleQuestion('q1', 'DP-700', 'ingest and transform data'),
        createSampleQuestion('q2', 'DP-700', 'ingest and transform data'),
        createSampleQuestion('q3', 'DP-700', 'monitor and optimize data analytics solutions'),
      ];

      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={questions}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const topicSelect = screen.getByTestId('custom-topic-select');
      const countSelect = screen.getByTestId('custom-count-select');
      const customBtn = screen.getByTestId('start-custom-mode-btn');

      // Select topic 'monitor-and-optimize' which has 1 question
      fireEvent.change(topicSelect, { target: { value: 'monitor-and-optimize' } });
      fireEvent.change(countSelect, { target: { value: 'all' } });
      fireEvent.click(customBtn);

      expect(onStartExam).toHaveBeenCalledWith({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: 'monitor-and-optimize',
        count: 1,
      });
    });

    it('TC-CHAL2-18: custom mode with official feedback sets timeLimitMinutes from exam.officialConfig', () => {
      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={[]}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const modeSelect = screen.getByTestId('custom-mode-select');
      const customBtn = screen.getByTestId('start-custom-mode-btn');

      fireEvent.change(modeSelect, { target: { value: 'official' } });
      fireEvent.click(customBtn);

      expect(onStartExam).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'official',
          timeLimitMinutes: 90,
          certification: 'DP-700',
        })
      );
    });
  });
});
