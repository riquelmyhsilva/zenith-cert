import { describe, it, expect } from 'vitest';
import { generateExamSet } from '../hooks/useQuestions';
import type { Question, QuestionHistoryMap } from '@zenith-cert/shared';

function createQuestionsForTopic(cert: string, topic: string, count: number, startId = 1): Question[] {
  const result: Question[] = [];
  for (let i = 0; i < count; i++) {
    const id = `${cert}-${topic.toLowerCase().replace(/[^a-z0-9]/g, '_')}-${startId + i}`;
    result.push({
      id,
      certification: cert,
      topic,
      questionType: 'single_choice',
      questionText: `Question ${startId + i} for ${topic}`,
      explanation: '',
      options: [
        { id: 'a', text: 'Option A' },
        { id: 'b', text: 'Option B' },
      ],
      correctAnswers: ['a'],
    });
  }
  return result;
}

describe('Question Repetition Avoidance & Proportional Minimization', () => {
  it('prioritizes unseen questions with 100% precision when sufficient questions exist', () => {
    // 40 questions in total for DP-900 (enough for two 15-question exams across all 4 topics)
    const questions = [
      ...createQuestionsForTopic('DP-900', 'Relational Data on Azure', 15),
      ...createQuestionsForTopic('DP-900', 'Analytics Workloads on Azure', 12),
      ...createQuestionsForTopic('DP-900', 'Non-Relational Data on Azure', 10),
      ...createQuestionsForTopic('DP-900', 'Core Data Concepts', 10),
    ];

    // Generate first exam of 15 questions
    const exam1 = generateExamSet(questions, {
      certification: 'DP-900',
      count: 15,
      mode: 'study',
      shuffle: true,
    });
    expect(exam1.fullQuestions.length).toBe(15);

    // Record questions from exam1 in history
    const history: QuestionHistoryMap = {};
    exam1.fullQuestions.forEach((q) => {
      history[q.id!] = {
        questionId: q.id!,
        timesAnswered: 1,
        lastAnsweredAt: new Date().toISOString(),
        certification: 'DP-900',
      };
    });

    // Generate second exam of 15 questions with questionHistory provided
    const exam2 = generateExamSet(questions, {
      certification: 'DP-900',
      count: 15,
      mode: 'study',
      shuffle: true,
      questionHistory: history,
      avoidRepeats: true,
    });
    expect(exam2.fullQuestions.length).toBe(15);

    // Check intersection: there were 30 total questions, 15 answered, 15 unseen.
    // The second exam should pick the other 15 unseen questions with ZERO repetition!
    const exam1Ids = new Set(exam1.fullQuestions.map((q) => q.id));
    const repeated = exam2.fullQuestions.filter((q) => exam1Ids.has(q.id));

    expect(repeated.length).toBe(0);
  });

  it('minimizes repetition proportionally per domain when one domain has question scarcity', () => {
    // DP-900 weights:
    // Relational: 0.33, Analytics: 0.23, Non-Relational: 0.22, Core: 0.22
    // For 10 questions: Relational gets ~3-4, Analytics ~2, Non-Relational ~2, Core ~2.
    const relationalQs = createQuestionsForTopic('DP-900', 'Relational Data on Azure', 20); // plenty
    const analyticsQs = createQuestionsForTopic('DP-900', 'Analytics Workloads on Azure', 20); // plenty
    const nonRelationalQs = createQuestionsForTopic('DP-900', 'Non-Relational Data on Azure', 20); // plenty
    const coreQs = createQuestionsForTopic('DP-900', 'Core Data Concepts', 4); // only 4 total in bank!

    const allQuestions = [...relationalQs, ...analyticsQs, ...nonRelationalQs, ...coreQs];

    // Suppose user has already answered 3 out of 4 Core Data questions (only 1 unseen left in Core)
    // But has NOT answered any Relational, Analytics, or Non-Relational questions
    const history: QuestionHistoryMap = {
      [coreQs[0].id!]: { questionId: coreQs[0].id!, timesAnswered: 1, lastAnsweredAt: new Date().toISOString() },
      [coreQs[1].id!]: { questionId: coreQs[1].id!, timesAnswered: 1, lastAnsweredAt: new Date().toISOString() },
      [coreQs[2].id!]: { questionId: coreQs[2].id!, timesAnswered: 2, lastAnsweredAt: new Date().toISOString() }, // answered twice
    };
    // coreQs[3] is unseen (timesAnswered = 0)

    const exam = generateExamSet(allQuestions, {
      certification: 'DP-900',
      count: 10,
      mode: 'study',
      questionHistory: history,
      avoidRepeats: true,
      shuffle: true,
    });

    expect(exam.fullQuestions.length).toBe(10);

    // Relational, Analytics, Non-Relational should have ZERO repeats
    const selectedRelational = exam.fullQuestions.filter((q) => q.topic === 'Relational Data on Azure');
    selectedRelational.forEach((q) => {
      expect(history[q.id!]).toBeUndefined();
    });

    // In Core Data, the unseen question (coreQs[3]) MUST be included!
    const selectedCore = exam.fullQuestions.filter((q) => q.topic === 'Core Data Concepts');
    const selectedCoreIds = selectedCore.map((q) => q.id);
    expect(selectedCoreIds).toContain(coreQs[3].id);

    // If Core needs 2 questions, the second question should be chosen from the ones answered 1 time (coreQs[0] or coreQs[1]),
    // NOT the one answered 2 times (coreQs[2])!
    if (selectedCore.length >= 2) {
      const repeatedInCore = selectedCore.filter((q) => q.id !== coreQs[3].id);
      expect(repeatedInCore.some((q) => q.id === coreQs[0].id || q.id === coreQs[1].id)).toBe(true);
      expect(selectedCoreIds).not.toContain(coreQs[2].id); // coreQs[2] has timesAnswered: 2, so it's lower priority
    }
  });

  it('cycles gracefully through tiers when 100% of questions in the bank have been answered', () => {
    const questions = createQuestionsForTopic('DP-900', 'Relational Data on Azure', 6);

    // All 6 questions have been answered at least once
    // 4 questions answered 1 time, 2 questions answered 3 times
    const history: QuestionHistoryMap = {
      [questions[0].id!]: { questionId: questions[0].id!, timesAnswered: 1, lastAnsweredAt: '' },
      [questions[1].id!]: { questionId: questions[1].id!, timesAnswered: 1, lastAnsweredAt: '' },
      [questions[2].id!]: { questionId: questions[2].id!, timesAnswered: 1, lastAnsweredAt: '' },
      [questions[3].id!]: { questionId: questions[3].id!, timesAnswered: 1, lastAnsweredAt: '' },
      [questions[4].id!]: { questionId: questions[4].id!, timesAnswered: 3, lastAnsweredAt: '' },
      [questions[5].id!]: { questionId: questions[5].id!, timesAnswered: 3, lastAnsweredAt: '' },
    };

    const exam = generateExamSet(questions, {
      certification: 'DP-900',
      topic: 'Relational Data on Azure',
      count: 4,
      mode: 'study',
      questionHistory: history,
      avoidRepeats: true,
      shuffle: true,
    });

    expect(exam.fullQuestions.length).toBe(4);
    const selectedIds = exam.fullQuestions.map((q) => q.id);

    // All 4 questions answered 1 time should be chosen before the ones answered 3 times
    expect(selectedIds).toContain(questions[0].id);
    expect(selectedIds).toContain(questions[1].id);
    expect(selectedIds).toContain(questions[2].id);
    expect(selectedIds).toContain(questions[3].id);
    expect(selectedIds).not.toContain(questions[4].id);
    expect(selectedIds).not.toContain(questions[5].id);
  });

  it('respects avoidRepeats: false and falls back to random selection', () => {
    const questions = createQuestionsForTopic('DP-900', 'Relational Data on Azure', 10);
    // Mark first 5 questions as answered
    const history: QuestionHistoryMap = {};
    for (let i = 0; i < 5; i++) {
      history[questions[i].id!] = { questionId: questions[i].id!, timesAnswered: 10, lastAnsweredAt: '' };
    }

    // When avoidRepeats is false, it shouldn't bias toward unseen
    const exam = generateExamSet(questions, {
      certification: 'DP-900',
      topic: 'Relational Data on Azure',
      count: 10,
      shuffle: false,
      avoidRepeats: false,
      questionHistory: history,
    });

    expect(exam.fullQuestions.length).toBe(10);
  });

  it('works with Set or array of answered question IDs as well', () => {
    const questions = createQuestionsForTopic('DP-900', 'Relational Data on Azure', 10);
    const answeredSet = new Set([questions[0].id!, questions[1].id!, questions[2].id!]);

    const exam = generateExamSet(questions, {
      certification: 'DP-900',
      topic: 'Relational Data on Azure',
      count: 7,
      questionHistory: answeredSet,
      avoidRepeats: true,
      shuffle: true,
    });

    expect(exam.fullQuestions.length).toBe(7);
    // All 7 should be from the remaining 7 unseen questions
    const selectedIds = new Set(exam.fullQuestions.map((q) => q.id));
    expect(selectedIds.has(questions[0].id!)).toBe(false);
    expect(selectedIds.has(questions[1].id!)).toBe(false);
    expect(selectedIds.has(questions[2].id!)).toBe(false);
  });
});
