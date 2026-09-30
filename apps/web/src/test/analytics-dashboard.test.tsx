import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GlobalMetricsGrid } from '../components/analytics/GlobalMetricsGrid';
import { DomainProficiencySection } from '../components/analytics/DomainProficiencySection';
import { ExecutionHistoryTable } from '../components/analytics/ExecutionHistoryTable';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { HubScreen } from '../screens/HubScreen';
import { calculateAnalytics, type ExamAttempt } from '@zenith-cert/shared';
import * as useAnalyticsHook from '../hooks/useAnalytics';
import * as useAuthHook from '../hooks/useAuth';

const mockAttempts: ExamAttempt[] = [
  {
    id: 'attempt-1',
    userId: 'test-user',
    certification: 'DP-900',
    mode: 'official',
    totalQuestions: 40,
    correctCount: 32,
    scorePercentage: 80,
    scaledScore: 800,
    passed: true,
    timeSpentSeconds: 1800,
    topicBreakdown: {
      'relational data': { name: 'Relational Data on Azure', total: 15, correct: 14 },
      'analytics workloads': { name: 'Analytics Workloads on Azure', total: 10, correct: 8 },
      'non-relational data': { name: 'Non-Relational Data on Azure', total: 10, correct: 6 },
      'core data concepts': { name: 'Core Data Concepts', total: 5, correct: 4 },
    },
    createdAt: '2026-08-16T10:00:00.000Z',
  },
  {
    id: 'attempt-2',
    userId: 'test-user',
    certification: 'DP-900',
    mode: 'study',
    totalQuestions: 20,
    correctCount: 12,
    scorePercentage: 60,
    scaledScore: 600,
    passed: false,
    timeSpentSeconds: 900,
    topicBreakdown: {
      'relational data': { name: 'Relational Data on Azure', total: 5, correct: 4 },
      'non-relational data': { name: 'Non-Relational Data on Azure', total: 10, correct: 4 },
      'core data concepts': { name: 'Core Data Concepts', total: 5, correct: 4 },
    },
    createdAt: '2026-08-17T14:00:00.000Z',
  },
];

describe('GlobalMetricsGrid Component', () => {
  it('renders all 5 primary global indicators and volume metrics', () => {
    const report = calculateAnalytics(mockAttempts);
    render(<GlobalMetricsGrid metrics={report.global} />);

    // 1. Total de Simulados
    const totalExamsCard = screen.getByTestId('metric-total-exams');
    expect(totalExamsCard).toHaveTextContent('2');
    expect(totalExamsCard).toHaveTextContent('50% APROVAÇÃO');

    // 2. Total de Questões Respondidas
    const totalQuestionsCard = screen.getByTestId('metric-total-questions');
    expect(totalQuestionsCard).toHaveTextContent('60');
    expect(totalQuestionsCard).toHaveTextContent('45s / questão');

    // 3. Distribuição de Resoluções
    const resolutionCard = screen.getByTestId('metric-resolution-distribution');
    expect(resolutionCard).toHaveTextContent('44');
    expect(resolutionCard).toHaveTextContent('16');

    // 4. Taxa de Aproveitamento Geral (Acurácia)
    const accuracyCard = screen.getByTestId('metric-accuracy');
    expect(accuracyCard).toHaveTextContent('73%');
    expect(accuracyCard).toHaveTextContent('ACIMA DO CORTE');

    // 5. Média de Desempenho por Simulado
    const avgScoreCard = screen.getByTestId('metric-avg-score');
    expect(avgScoreCard).toHaveTextContent('70%');
    expect(avgScoreCard).toHaveTextContent('700 pts');

    // 6. Tempo Total de Estudo
    const timeCard = screen.getByTestId('metric-study-time');
    expect(timeCard).toHaveTextContent('45m');
  });
});

describe('DomainProficiencySection Component', () => {
  it('renders granular domain list, proficiency meters, and critical gaps diagnosis', () => {
    const report = calculateAnalytics(mockAttempts);
    const onPractice = vi.fn();

    render(
      <DomainProficiencySection
        domains={report.domains}
        criticalGaps={report.criticalGaps}
        onPracticeDomain={onPractice}
      />
    );

    // Critical gaps diagnosis alert
    const criticalCard = screen.getByTestId('critical-gaps-card');
    expect(criticalCard).toBeInTheDocument();
    expect(criticalCard).toHaveTextContent(/DIAGNÓSTICO DE TÓPICOS CRÍTICOS/i);
    expect(criticalCard).toHaveTextContent('Non-Relational Data on Azure');
    expect(criticalCard).toHaveTextContent('50% de acerto');

    // Granular domain cards
    const nonRelCard = screen.getByTestId('domain-card-non-relational data');
    expect(nonRelCard).toHaveTextContent(/Crítico/i);
    expect(nonRelCard).toHaveTextContent('50%');

    const relCard = screen.getByTestId('domain-card-relational data');
    expect(relCard).toHaveTextContent(/Dominado/i);
    expect(relCard).toHaveTextContent('90%');

    // Test CTA interaction
    const practiceBtns = screen.getAllByRole('button', { name: /praticar/i });
    expect(practiceBtns.length).toBeGreaterThan(0);
    fireEvent.click(practiceBtns[0]);
    expect(onPractice).toHaveBeenCalledWith('non-relational data');
  });
});

describe('ExecutionHistoryTable Component', () => {
  it('renders history table with formatted columns and filters by mode', () => {
    render(<ExecutionHistoryTable history={mockAttempts} />);

    expect(screen.getByText('HISTÓRICO DE EXECUÇÕES')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('APROVADO')).toBeInTheDocument();
    expect(screen.getByText('NÃO APROVADO')).toBeInTheDocument();

    // Test Mode Filter
    const filterSelect = screen.getByLabelText(/filtrar por modo/i);
    fireEvent.change(filterSelect, { target: { value: 'official' } });

    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.queryByText('60%')).toBeNull();
  });
});

describe('AnalyticsScreen Component', () => {
  beforeEach(() => {
    vi.spyOn(useAuthHook, 'useAuth').mockReturnValue({
      user: { uid: 'test-user', email: 'test@example.com', displayName: 'Test User' } as any,
      isAdmin: false,
      loading: false,
      isAuthenticated: true,
    });
  });

  it('renders empty state when user has no completed exams', () => {
    vi.spyOn(useAnalyticsHook, 'useAnalytics').mockReturnValue({
      report: calculateAnalytics([]),
      rawAttempts: [],
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    const onStartExam = vi.fn();
    render(<AnalyticsScreen onReturnHub={vi.fn()} onStartExam={onStartExam} />);

    expect(screen.getByTestId('analytics-empty-state')).toBeInTheDocument();
    expect(screen.getByText(/Nenhum simulado finalizado ainda/i)).toBeInTheDocument();

    const startBtn = screen.getByTestId('empty-start-exam-btn');
    fireEvent.click(startBtn);
    expect(onStartExam).toHaveBeenCalledTimes(1);
  });

  it('renders populated analytics dashboard with return to hub button', () => {
    vi.spyOn(useAnalyticsHook, 'useAnalytics').mockReturnValue({
      report: calculateAnalytics(mockAttempts),
      rawAttempts: mockAttempts,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    const onReturnHub = vi.fn();
    render(<AnalyticsScreen onReturnHub={onReturnHub} />);

    expect(screen.getByText(/Telemetria & Métricas de Desempenho/i)).toBeInTheDocument();
    expect(screen.getByTestId('metric-total-exams')).toBeInTheDocument();
    expect(screen.getByTestId('metric-resolution-distribution')).toBeInTheDocument();

    const returnBtn = screen.getByTestId('return-to-hub-btn');
    fireEvent.click(returnBtn);
    expect(onReturnHub).toHaveBeenCalledTimes(1);
  });
});

describe('HubScreen Navigation to Analytics', () => {
  it('triggers onOpenAnalytics when clicking Telemetria tab or stats card CTA', () => {
    const onOpenAnalytics = vi.fn();

    render(
      <HubScreen
        onStartExam={vi.fn()}
        activeSession={null}
        onOpenAnalytics={onOpenAnalytics}
      />
    );

    const navBtn = screen.getByTestId('nav-to-analytics-btn');
    fireEvent.click(navBtn);
    expect(onOpenAnalytics).toHaveBeenCalledTimes(1);

    const ctaBtn = screen.getByTestId('stats-to-analytics-btn');
    fireEvent.click(ctaBtn);
    expect(onOpenAnalytics).toHaveBeenCalledTimes(2);
  });
});
