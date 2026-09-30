import { describe, it, expect } from 'vitest';
import {
  calculateAnalytics,
  normalizeTopicName,
  type ExamAttempt,
} from '@zenith-cert/shared';

describe('Analytics Engine (@zenith-cert/shared)', () => {
  describe('normalizeTopicName', () => {
    it('normalizes known canonical DP-900 domains correctly', () => {
      expect(normalizeTopicName('relational data')).toBe('Relational Data on Azure');
      expect(normalizeTopicName('RELATIONAL DATA ON AZURE')).toBe('Relational Data on Azure');
      expect(normalizeTopicName('analytics workloads')).toBe('Analytics Workloads on Azure');
      expect(normalizeTopicName('non-relational data')).toBe('Non-Relational Data on Azure');
      expect(normalizeTopicName('core data concepts')).toBe('Core Data Concepts');
    });

    it('falls back to Title Case for custom or unmapped topics', () => {
      expect(normalizeTopicName('security and governance')).toBe('Security And Governance');
    });
  });

  describe('calculateAnalytics with empty attempts', () => {
    it('returns clean zeroed default report when attempts list is empty or undefined', () => {
      const emptyReport = calculateAnalytics([]);
      expect(emptyReport.hasData).toBe(false);
      expect(emptyReport.global.totalExams).toBe(0);
      expect(emptyReport.global.totalQuestionsAnswered).toBe(0);
      expect(emptyReport.global.totalCorrect).toBe(0);
      expect(emptyReport.global.totalIncorrect).toBe(0);
      expect(emptyReport.global.overallAccuracy).toBe(0);
      expect(emptyReport.global.avgScorePercentage).toBe(0);
      expect(emptyReport.global.avgScaledScore).toBe(0);
      expect(emptyReport.global.passRate).toBe(0);
      expect(emptyReport.domains).toEqual([]);
      expect(emptyReport.criticalGaps).toEqual([]);
      expect(emptyReport.history).toEqual([]);
    });
  });

  describe('calculateAnalytics with realistic exam attempts', () => {
    const mockAttempts: ExamAttempt[] = [
      {
        id: 'attempt-1',
        userId: 'user-123',
        certification: 'DP-900',
        mode: 'official',
        totalQuestions: 40,
        correctCount: 32,
        scorePercentage: 80,
        scaledScore: 800,
        passed: true,
        timeSpentSeconds: 1800, // 30 min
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
        userId: 'user-123',
        certification: 'DP-900',
        mode: 'study',
        totalQuestions: 20,
        correctCount: 12,
        scorePercentage: 60,
        scaledScore: 600,
        passed: false,
        timeSpentSeconds: 900, // 15 min
        topicBreakdown: {
          'relational data': { name: 'Relational Data on Azure', total: 5, correct: 4 },
          'non-relational data': { name: 'Non-Relational Data on Azure', total: 10, correct: 4 },
          'core data concepts': { name: 'Core Data Concepts', total: 5, correct: 4 },
        },
        createdAt: '2026-08-17T14:00:00.000Z',
      },
    ];

    it('calculates global volume and precision metrics correctly', () => {
      const report = calculateAnalytics(mockAttempts);

      expect(report.hasData).toBe(true);
      // Total de Simulados: 2
      expect(report.global.totalExams).toBe(2);
      // Total de Questões Respondidas: 40 + 20 = 60
      expect(report.global.totalQuestionsAnswered).toBe(60);
      // Total de Acertos: 32 + 12 = 44
      expect(report.global.totalCorrect).toBe(44);
      // Total de Erros: 60 - 44 = 16
      expect(report.global.totalIncorrect).toBe(16);
      // Acurácia Geral: (44 / 60) * 100 = 73.333% -> 73%
      expect(report.global.overallAccuracy).toBe(73);
      // Média de Desempenho por Simulado: (80 + 60) / 2 = 70%
      expect(report.global.avgScorePercentage).toBe(70);
      // Média Scaled Score: (800 + 600) / 2 = 700
      expect(report.global.avgScaledScore).toBe(700);
      // Taxa de Aprovação: 1 de 2 = 50%
      expect(report.global.passedExams).toBe(1);
      expect(report.global.passRate).toBe(50);
      // Tempo Total: 1800 + 900 = 2700s (45 min)
      expect(report.global.totalTimeSpentSeconds).toBe(2700);
      // Tempo Médio por Simulado: 2700 / 2 = 1350s (22.5 min)
      expect(report.global.avgTimePerExamSeconds).toBe(1350);
      // Tempo Médio por Questão: 2700 / 60 = 45s
      expect(report.global.avgTimePerQuestionSeconds).toBe(45);
    });

    it('calculates dimensional domain proficiency and classifies critical topics', () => {
      const report = calculateAnalytics(mockAttempts);

      expect(report.domains.length).toBe(4);

      // Non-relational data: total 20, correct 10 -> 50% (critical)
      const nonRel = report.domains.find((d) => d.topicKey === 'non-relational data');
      expect(nonRel).toBeDefined();
      expect(nonRel?.totalQuestions).toBe(20);
      expect(nonRel?.correctCount).toBe(10);
      expect(nonRel?.incorrectCount).toBe(10);
      expect(nonRel?.accuracyPercentage).toBe(50);
      expect(nonRel?.status).toBe('critical');

      // Relational data: total 20, correct 18 -> 90% (mastered)
      const rel = report.domains.find((d) => d.topicKey === 'relational data');
      expect(rel).toBeDefined();
      expect(rel?.totalQuestions).toBe(20);
      expect(rel?.correctCount).toBe(18);
      expect(rel?.accuracyPercentage).toBe(90);
      expect(rel?.status).toBe('mastered');

      // Analytics workloads: total 10, correct 8 -> 80% (adequate)
      const analyticsWorkloads = report.domains.find((d) => d.topicKey === 'analytics workloads');
      expect(analyticsWorkloads).toBeDefined();
      expect(analyticsWorkloads?.accuracyPercentage).toBe(80);
      expect(analyticsWorkloads?.status).toBe('adequate');

      // Critical gaps should contain 'non-relational data'
      expect(report.criticalGaps.length).toBe(1);
      expect(report.criticalGaps[0].topicKey).toBe('non-relational data');
      expect(report.criticalGaps[0].accuracyPercentage).toBe(50);
    });
  });
});
