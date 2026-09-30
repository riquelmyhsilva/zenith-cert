import { describe, it, expect } from 'vitest';
import {
  evaluateQuestionAnswer,
  gradeExamSubmission,
  sanitizeQuestion,
  type Question,
  type SingleChoiceQuestion,
  type MultipleChoiceQuestion,
  type DropdownQuestion,
  type YesNoGridQuestion,
  type DragDropQuestion,
  type UserAnswersMap,
} from '@zenith-cert/shared';
import { generateExamSet } from '../hooks/useQuestions';

describe('Official Exam Grading Regression Suite [BUG Fix: 100% error rate in official mode]', () => {
  const fullQuestions: Question[] = [
    {
      id: 'q1_single',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Azure SQL Database é um serviço PaaS relacional.',
      questionText: 'Qual serviço do Azure oferece um banco relacional como PaaS?',
      options: [
        { id: 'opt_a', text: 'Azure SQL Database' },
        { id: 'opt_b', text: 'Azure Blob Storage' },
        { id: 'opt_c', text: 'Azure Cosmos DB Table API' },
      ],
      correctAnswers: ['opt_a'],
    } as SingleChoiceQuestion,
    {
      id: 'q2_multi',
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Blob e Table são armazenamentos não relacionais no Azure Storage.',
      questionText: 'Selecione dois serviços não relacionais do Azure Storage:',
      options: [
        { id: 'opt_blob', text: 'Azure Blob Storage' },
        { id: 'opt_table', text: 'Azure Table Storage' },
        { id: 'opt_synapse', text: 'Azure Synapse Analytics' },
      ],
      correctAnswers: ['opt_blob', 'opt_table'],
    } as MultipleChoiceQuestion,
    {
      id: 'q3_dropdown',
      questionType: 'dropdown',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Synapse para DW e Event Hubs para ingestão em tempo real.',
      questionText: 'Complete a arquitetura: Para DW use [1] e para streaming use [2].',
      slots: [
        { id: 'slot_dw', options: ['Synapse Analytics', 'Azure Cosmos DB'] },
        { id: 'slot_stream', options: ['Azure Event Hubs', 'Azure Blob Storage'] },
      ],
      correctAnswers: {
        slot_dw: 'Synapse Analytics',
        slot_stream: 'Azure Event Hubs',
      },
    } as DropdownQuestion,
    {
      id: 'q4_yesno',
      questionType: 'yes_no_grid',
      certification: 'DP-900',
      topic: 'core data concepts',
      explanation: 'Dados relacionais seguem esquema rígido; NoSQL é flexível.',
      questionText: 'Julgue as afirmações sobre conceitos de dados:',
      statements: [
        { id: 'st_1', text: 'Bancos relacionais exigem esquema estrito pré-definido.' },
        { id: 'st_2', text: 'Bancos de documentos NoSQL não suportam consultas JSON.' },
      ],
      correctAnswers: {
        st_1: 'Yes',
        st_2: 'No',
      },
    } as YesNoGridQuestion,
    {
      id: 'q5_dragdrop',
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Power BI para visualização e Data Factory para orquestração ETL.',
      questionText: 'Associe cada ferramenta à sua finalidade principal:',
      items: [
        { id: 'item_pbi', text: 'Power BI' },
        { id: 'item_adf', text: 'Azure Data Factory' },
      ],
      targets: [
        { id: 'target_viz', label: 'Visualização de Relatórios' },
        { id: 'target_etl', label: 'Orquestração e Pipeline ETL' },
      ],
      correctMapping: {
        target_viz: 'item_pbi',
        target_etl: 'item_adf',
      },
    } as DragDropQuestion,
  ];

  it('demonstrates the root cause: grading against sanitized questions produces 0% score', () => {
    // Sanitized questions simulate what the client sees in official mode
    const sanitizedQuestions = fullQuestions.map((q) => sanitizeQuestion(q));

    // User provides 100% correct answers
    const userAnswers: UserAnswersMap = {
      0: 'opt_a',
      1: ['opt_blob', 'opt_table'],
      2: { slot_dw: 'Synapse Analytics', slot_stream: 'Azure Event Hubs' },
      3: { st_1: 'Yes', st_2: 'No' },
      4: { target_viz: 'item_pbi', target_etl: 'item_adf' },
    };

    // If graded directly with sanitized questions (old bug behavior)
    const buggyAttempt = gradeExamSubmission({
      questions: sanitizedQuestions as Question[],
      userAnswers,
      certification: 'DP-900',
      mode: 'official',
    });

    expect(buggyAttempt.correctCount).toBe(0);
    expect(buggyAttempt.scorePercentage).toBe(0);
    expect(buggyAttempt.scaledScore).toBe(0);
    expect(buggyAttempt.passed).toBe(false);
  });

  it('verifies the fix: grading with fullQuestions preserves accurate scoring in official mode', () => {
    const { examQuestions, fullQuestions: examFullQuestions } = generateExamSet(fullQuestions, {
      mode: 'official',
      count: 5,
      shuffle: false,
      sanitize: true,
    });

    // Frontend displays sanitized questions
    expect((examQuestions[0] as any).correctAnswers).toBeUndefined();
    expect((examQuestions[1] as any).correctAnswers).toBeUndefined();
    expect((examQuestions[2] as any).correctAnswers).toBeUndefined();
    expect((examQuestions[3] as any).correctAnswers).toBeUndefined();
    expect((examQuestions[4] as any).correctMapping).toBeUndefined();

    const correctAnswersMap: Record<string, any> = {
      q1_single: 'opt_a',
      q2_multi: ['opt_table', 'opt_blob'], // order-independent
      q3_dropdown: { slot_dw: 'Synapse Analytics', slot_stream: 'Azure Event Hubs' },
      q4_yesno: { st_1: 'Yes', st_2: 'No' },
      q5_dragdrop: { target_viz: 'item_pbi', target_etl: 'item_adf' },
    };

    const perfectAnswers: UserAnswersMap = {};
    examFullQuestions.forEach((q, idx) => {
      perfectAnswers[idx] = correctAnswersMap[q.id!];
    });

    // Using questionsToGrade = fullQuestions || questions (the fix in useExamSession)
    const questionsToGrade = examFullQuestions || examQuestions;
    const attempt = gradeExamSubmission({
      questions: questionsToGrade as Question[],
      userAnswers: perfectAnswers,
      certification: 'DP-900',
      mode: 'official',
      timeSpentSeconds: 900,
      userId: 'test-user-123',
    });

    expect(attempt.totalQuestions).toBe(5);
    expect(attempt.correctCount).toBe(5);
    expect(attempt.scorePercentage).toBe(100);
    expect(attempt.scaledScore).toBe(1000);
    expect(attempt.passed).toBe(true);
    expect(attempt.topicBreakdown['relational data'].correct).toBe(1);
    expect(attempt.topicBreakdown['non-relational data'].correct).toBe(1);
    expect(attempt.topicBreakdown['analytics workloads'].correct).toBe(2);
    expect(attempt.topicBreakdown['core data concepts'].correct).toBe(1);
  });

  it('correctly calculates partial scores across all question types (4 out of 5 = 80% / 800 points / Aprovado)', () => {
    const userAnswers: UserAnswersMap = {
      0: 'opt_a', // Single choice: Correct
      1: ['opt_blob', 'opt_table'], // Multiple choice: Correct
      2: { slot_dw: 'Synapse Analytics', slot_stream: 'Azure Blob Storage' }, // Dropdown: Incorrect (1 slot wrong)
      3: { st_1: 'Yes', st_2: 'No' }, // Yes/No: Correct
      4: { target_viz: 'item_pbi', target_etl: 'item_adf' }, // Drag & Drop: Correct
    };

    const attempt = gradeExamSubmission({
      questions: fullQuestions,
      userAnswers,
      certification: 'DP-900',
      mode: 'official',
    });

    expect(attempt.totalQuestions).toBe(5);
    expect(attempt.correctCount).toBe(4);
    expect(attempt.scorePercentage).toBe(80);
    expect(attempt.scaledScore).toBe(800);
    expect(attempt.passed).toBe(true);
    expect(attempt.topicBreakdown['analytics workloads'].correct).toBe(1);
    expect(attempt.topicBreakdown['analytics workloads'].total).toBe(2);
  });

  it('correctly calculates failing score (2 out of 5 = 40% / 400 points / Não Aprovado)', () => {
    const userAnswers: UserAnswersMap = {
      0: 'opt_b', // Single choice: Incorrect
      1: ['opt_synapse', 'opt_table'], // Multiple choice: Incorrect
      2: { slot_dw: 'Synapse Analytics', slot_stream: 'Azure Event Hubs' }, // Dropdown: Correct
      3: { st_1: 'No', st_2: 'No' }, // Yes/No: Incorrect
      4: { target_viz: 'item_pbi', target_etl: 'item_adf' }, // Drag & Drop: Correct
    };

    const attempt = gradeExamSubmission({
      questions: fullQuestions,
      userAnswers,
      certification: 'DP-900',
      mode: 'official',
    });

    expect(attempt.totalQuestions).toBe(5);
    expect(attempt.correctCount).toBe(2);
    expect(attempt.scorePercentage).toBe(40);
    expect(attempt.scaledScore).toBe(400);
    expect(attempt.passed).toBe(false);
  });

  it('evaluates individual questions correctly for all 5 types', () => {
    // 1. Single Choice
    expect(evaluateQuestionAnswer(fullQuestions[0], 'opt_a')).toBe(true);
    expect(evaluateQuestionAnswer(fullQuestions[0], 'opt_b')).toBe(false);

    // 2. Multiple Choice
    expect(evaluateQuestionAnswer(fullQuestions[1], ['opt_blob', 'opt_table'])).toBe(true);
    expect(evaluateQuestionAnswer(fullQuestions[1], ['OPT_TABLE', 'OPT_BLOB'])).toBe(true);
    expect(evaluateQuestionAnswer(fullQuestions[1], ['opt_blob'])).toBe(false);
    expect(evaluateQuestionAnswer(fullQuestions[1], ['opt_blob', 'opt_synapse'])).toBe(false);

    // 3. Dropdown
    expect(
      evaluateQuestionAnswer(fullQuestions[2], {
        slot_dw: 'Synapse Analytics',
        slot_stream: 'Azure Event Hubs',
      })
    ).toBe(true);
    expect(
      evaluateQuestionAnswer(fullQuestions[2], {
        slot_dw: 'Synapse Analytics',
        slot_stream: 'Wrong',
      })
    ).toBe(false);

    // 4. Yes/No Grid
    expect(
      evaluateQuestionAnswer(fullQuestions[3], {
        st_1: 'Yes',
        st_2: 'No',
      })
    ).toBe(true);
    expect(
      evaluateQuestionAnswer(fullQuestions[3], {
        st_1: 'No',
        st_2: 'No',
      })
    ).toBe(false);

    // 5. Drag and Drop
    expect(
      evaluateQuestionAnswer(fullQuestions[4], {
        target_viz: 'item_pbi',
        target_etl: 'item_adf',
      })
    ).toBe(true);
    expect(
      evaluateQuestionAnswer(fullQuestions[4], {
        target_viz: 'item_adf',
        target_etl: 'item_pbi',
      })
    ).toBe(false);
  });
});
