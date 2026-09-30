import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExamScreen } from '../screens/ExamScreen';
import { ResultsScreen } from '../screens/ResultsScreen';
import { isUserAdmin } from '../hooks/useAuth';
import type { ExamConfig, SingleChoiceQuestion } from '@zenith-cert/shared';

describe('Admin Authorization & Debug Layout', () => {
  describe('isUserAdmin helper', () => {
    it('authorizes users with verified email and admin custom claims', () => {
      const mockUser: any = { email: 'admin@zenith.com', uid: 'admin-123', emailVerified: true };
      expect(isUserAdmin(mockUser, { admin: true })).toBe(true);
      expect(isUserAdmin(mockUser, { role: 'admin' })).toBe(true);
    });

    it('rejects users with unverified emails even if they have claims', () => {
      const mockUnverifiedUser: any = { email: 'admin@zenith.com', uid: 'admin-123', emailVerified: false };
      expect(isUserAdmin(mockUnverifiedUser, { admin: true })).toBe(false);
      expect(isUserAdmin(mockUnverifiedUser, { role: 'admin' })).toBe(false);
    });

    it('rejects unauthorized users without admin claims', () => {
      const mockNormalUser: any = { email: 'student@gmail.com', uid: 'user-789', emailVerified: true };
      expect(isUserAdmin(mockNormalUser)).toBe(false);
      expect(isUserAdmin(mockNormalUser, { role: 'user' })).toBe(false);
      expect(isUserAdmin(null)).toBe(false);
    });
  });

  describe('ExamScreen sourceQuestionNumber debug badge', () => {
    const mockQuestion: SingleChoiceQuestion = {
      id: 'q-101',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Qual opção descreve o Azure SQL Database?',
      sourceQuestionNumber: 42,
      explanation: 'Explicação do Azure SQL Database',
      options: [
        { id: 'opt-a', text: 'PaaS' },
        { id: 'opt-b', text: 'IaaS' },
      ],
      correctAnswers: ['opt-a'],
    };

    const config: ExamConfig = {
      mode: 'official',
      timeLimitMinutes: 60,
      certification: 'DP-900',
    };

    it('renders the sourceQuestionNumber debug badge when isAdmin is true', () => {
      render(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const debugBadge = screen.getByTestId('admin-debug-source');
      expect(debugBadge).toBeInTheDocument();
      expect(debugBadge).toHaveTextContent('Q#42');
      expect(debugBadge).toHaveTextContent('FONTE:');
    });

    it('does NOT render the debug badge when isAdmin is false', () => {
      render(
        <ExamScreen
          questions={[mockQuestion]}
          config={config}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-debug-source')).toBeNull();
    });

    it('renders across other modes (e.g. study and full) for admin', () => {
      const studyConfig: ExamConfig = {
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-900',
      };

      render(
        <ExamScreen
          questions={[mockQuestion]}
          config={studyConfig}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      const debugBadge = screen.getByTestId('admin-debug-source');
      expect(debugBadge).toBeInTheDocument();
      expect(debugBadge).toHaveTextContent('Q#42');
    });
  });

  describe('ResultsScreen sourceQuestionNumber debug badge', () => {
    const mockQuestion: SingleChoiceQuestion = {
      id: 'q-101',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Qual opção descreve o Azure SQL Database?',
      sourceQuestionNumber: 88,
      explanation: 'Explicação detalhada da questão 88',
      options: [
        { id: 'opt-a', text: 'PaaS' },
        { id: 'opt-b', text: 'IaaS' },
      ],
      correctAnswers: ['opt-a'],
    };

    const mockAttempt = {
      certification: 'DP-900',
      mode: 'official' as const,
      totalQuestions: 1,
      correctCount: 1,
      scorePercentage: 100,
      scaledScore: 1000,
      passed: true,
      timeSpentSeconds: 120,
      topicBreakdown: {
        'relational data': { name: 'relational data', total: 1, correct: 1 },
      },
    };

    it('renders sourceQuestionNumber in ResultsScreen when isAdmin is true', () => {
      render(
        <ResultsScreen
          attempt={mockAttempt}
          questions={[mockQuestion]}
          userAnswers={{ 0: 'opt-a' }}
          flaggedQuestions={new Set()}
          isAdmin={true}
          onRetryAll={vi.fn()}
          onRetryFailed={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      const debugBadge = screen.getByTestId('admin-debug-source-review');
      expect(debugBadge).toBeInTheDocument();
      expect(debugBadge).toHaveTextContent('Q#88');
    });

    it('does NOT render sourceQuestionNumber in ResultsScreen when isAdmin is false', () => {
      render(
        <ResultsScreen
          attempt={mockAttempt}
          questions={[mockQuestion]}
          userAnswers={{ 0: 'opt-a' }}
          flaggedQuestions={new Set()}
          isAdmin={false}
          onRetryAll={vi.fn()}
          onRetryFailed={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-debug-source-review')).toBeNull();
    });
  });
});
