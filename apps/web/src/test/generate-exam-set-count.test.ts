import { describe, it, expect } from 'vitest';
import { generateExamSet } from '../hooks/useQuestions';
import { Question } from '@zenith-cert/shared';

function createMockQuestions(cert: string, topicDistribution: Record<string, number>): Question[] {
  const questions: Question[] = [];
  let id = 1;

  Object.entries(topicDistribution).forEach(([topic, count]) => {
    for (let i = 0; i < count; i++) {
      questions.push({
        id: `${cert}-${topic}-${id++}`,
        questionType: 'single_choice',
        certification: cert,
        topic,
        explanation: '',
        questionText: `Sample question ${id} for ${topic}`,
        options: [
          { id: 'a', text: 'Option A' },
          { id: 'b', text: 'Option B' },
        ],
        correctAnswers: ['a'],
      });
    }
  });

  return questions;
}

describe('generateExamSet exact count guarantee', () => {
  it('returns exactly 15 questions for DP-600 without 1-question overshoot', () => {
    // DP-600 has weights [0.45, 0.30, 0.15, 0.10].
    // Math.round previously gave [7, 5, 2, 2] = 16 questions.
    const questions = createMockQuestions('DP-600', {
      'prepare and serve data': 20,
      'implement and manage semantic models': 20,
      'plan, implement, and manage a solution for data analytics': 20,
      'explore and analyze data': 20,
    });

    const result = generateExamSet(questions, {
      certification: 'DP-600',
      mode: 'study',
      count: 15,
      shuffle: false,
    });

    expect(result.examQuestions.length).toBe(15);
    expect(result.fullQuestions.length).toBe(15);
  });

  it('returns exactly requested count across diverse values (5, 10, 15, 20, 25, 45) for DP-600', () => {
    const questions = createMockQuestions('DP-600', {
      'prepare and serve data': 30,
      'implement and manage semantic models': 30,
      'plan, implement, and manage a solution for data analytics': 30,
      'explore and analyze data': 30,
    });

    const testCounts = [5, 10, 15, 20, 25, 45];
    for (const count of testCounts) {
      const result = generateExamSet(questions, {
        certification: 'DP-600',
        mode: 'study',
        count,
        shuffle: false,
      });

      expect(result.examQuestions.length).toBe(count);
      expect(result.fullQuestions.length).toBe(count);
    }
  });

  it('returns exactly requested count for DP-700 and DP-900', () => {
    const dp700Questions = createMockQuestions('DP-700', {
      'ingest and transform data': 25,
      'monitor and optimize data analytics solutions': 25,
      'design and implement data security and governance': 25,
      'design and implement a data analytics architecture': 25,
    });

    const dp900Questions = createMockQuestions('DP-900', {
      'relational data': 25,
      'analytics workloads': 25,
      'non-relational data': 25,
      'core data concepts': 25,
    });

    const r700 = generateExamSet(dp700Questions, {
      certification: 'DP-700',
      mode: 'study',
      count: 15,
    });
    expect(r700.examQuestions.length).toBe(15);

    const r900 = generateExamSet(dp900Questions, {
      certification: 'DP-900',
      mode: 'study',
      count: 15,
    });
    expect(r900.examQuestions.length).toBe(15);
  });

  it('handles case where available questions are fewer than requested count', () => {
    const smallSet = createMockQuestions('DP-600', {
      'prepare and serve data': 2,
      'implement and manage semantic models': 2,
      'plan, implement, and manage a solution for data analytics': 2,
      'explore and analyze data': 2,
    }); // total 8 questions

    const result = generateExamSet(smallSet, {
      certification: 'DP-600',
      mode: 'study',
      count: 15,
    });

    expect(result.examQuestions.length).toBe(8);
  });
});
