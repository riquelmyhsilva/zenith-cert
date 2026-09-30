import { describe, it, expect } from 'vitest';
import { evaluateQuestionAnswer, gradeExamSubmission } from '@zenith-cert/shared';
import type { Question, UserAnswersMap } from '@zenith-cert/shared';

describe('Grading and Evaluation Suite (@zenith-cert/shared)', () => {
  const sampleQuestions: Question[] = [
    {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Azure SQL é relacional.',
      questionText: 'Q1',
      options: [
        { id: 'opt1', text: 'Azure SQL' },
        { id: 'opt2', text: 'Cosmos' },
      ],
      correctAnswers: ['opt1'],
    },
    {
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Ambos NoSQL.',
      questionText: 'Q2',
      options: [
        { id: 'a', text: 'Blob' },
        { id: 'b', text: 'Table' },
        { id: 'c', text: 'SQL' },
      ],
      correctAnswers: ['a', 'b'],
    },
    {
      questionType: 'dropdown',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Synapse.',
      questionText: 'Q3',
      slots: [{ id: 's1', options: ['Synapse', 'SQL'] }],
      correctAnswers: { s1: 'Synapse' },
    },
    {
      questionType: 'yes_no_grid',
      certification: 'DP-900',
      topic: 'core data concepts',
      explanation: 'Grid.',
      questionText: 'Q4',
      statements: [{ id: 'st1', text: 'Stmt 1' }],
      correctAnswers: { st1: 'Yes' },
    },
  ];

  it('correctly handles malformed and invalid answers safely without throwing', () => {
    const q = sampleQuestions[0];
    expect(evaluateQuestionAnswer(q, undefined)).toBe(false);
    expect(evaluateQuestionAnswer(q, null)).toBe(false);
    expect(evaluateQuestionAnswer(q, 123 as any)).toBe(false);

    const dropdownQ = sampleQuestions[2];
    expect(evaluateQuestionAnswer(dropdownQ, 'string_instead_of_object')).toBe(false);
    expect(evaluateQuestionAnswer(dropdownQ, null)).toBe(false);
    expect(evaluateQuestionAnswer(dropdownQ, [])).toBe(false);
  });

  it('calculates perfect score (100% / 1000 scaled score / passed = true)', () => {
    const answers: UserAnswersMap = {
      0: 'opt1',
      1: ['a', 'b'],
      2: { s1: 'Synapse' },
      3: { st1: 'Yes' },
    };

    const result = gradeExamSubmission({
      questions: sampleQuestions,
      userAnswers: answers,
      certification: 'DP-900',
      mode: 'official',
      timeSpentSeconds: 1200,
    });

    expect(result.correctCount).toBe(4);
    expect(result.totalQuestions).toBe(4);
    expect(result.scorePercentage).toBe(100);
    expect(result.scaledScore).toBe(1000);
    expect(result.passed).toBe(true);
    expect(result.topicBreakdown['relational data'].correct).toBe(1);
    expect(result.topicBreakdown['non-relational data'].correct).toBe(1);
    expect(result.topicBreakdown['analytics workloads'].correct).toBe(1);
    expect(result.topicBreakdown['core data concepts'].correct).toBe(1);
  });

  it('calculates failing score below 70% threshold (scaledScore < 700 / passed = false)', () => {
    const answers: UserAnswersMap = {
      0: 'opt1', // Correct (1/4 = 25%)
      1: ['c'],
      2: { s1: 'SQL' },
      3: { st1: 'No' },
    };

    const result = gradeExamSubmission({
      questions: sampleQuestions,
      userAnswers: answers,
      certification: 'DP-900',
      mode: 'official',
    });

    expect(result.correctCount).toBe(1);
    expect(result.scorePercentage).toBe(25);
    expect(result.scaledScore).toBe(250);
    expect(result.passed).toBe(false);
  });

  it('evaluates multiple choice order independence and case insensitivity', () => {
    const q = sampleQuestions[1]; // correctAnswers: ['a', 'b']
    expect(evaluateQuestionAnswer(q, ['b', 'a'])).toBe(true);
    expect(evaluateQuestionAnswer(q, ['A', 'B'])).toBe(true);
    expect(evaluateQuestionAnswer(q, ['a'])).toBe(false);
    expect(evaluateQuestionAnswer(q, ['a', 'b', 'c'])).toBe(false);
  });
});
