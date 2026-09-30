import { describe, it, expect } from 'vitest';
import {
  sanitizeQuestion,
  type Question,
  type SingleChoiceQuestion,
  type MultipleChoiceQuestion,
  type DropdownQuestion,
  type YesNoGridQuestion,
  type DragDropQuestion,
} from '@zenith-cert/shared';

describe('Security Flow: Question Sanitization and Server-Side Guard', () => {
  const singleQ: SingleChoiceQuestion = {
    questionType: 'single_choice',
    certification: 'DP-900',
    topic: 'relational data',
    explanation: 'Explicação secreta',
    questionText: 'Qual serviço é PaaS?',
    options: [
      { id: 'a', text: 'Azure SQL Database' },
      { id: 'b', text: 'VM' },
    ],
    correctAnswers: ['a'],
  };

  const multiQ: MultipleChoiceQuestion = {
    questionType: 'multiple_choice',
    certification: 'DP-900',
    topic: 'non-relational data',
    explanation: 'Explicação secreta multi',
    questionText: 'Selecione dois serviços:',
    options: [
      { id: 'a', text: 'Cosmos' },
      { id: 'b', text: 'Table' },
      { id: 'c', text: 'SQL' },
    ],
    correctAnswers: ['a', 'b'],
  };

  const dropQ: DropdownQuestion = {
    questionType: 'dropdown',
    certification: 'DP-900',
    topic: 'analytics workloads',
    explanation: 'Explicação secreta dropdown',
    questionText: 'Para processamento em lote use ___.',
    slots: [{ id: 's1', options: ['Synapse', 'Event Hub'] }],
    correctAnswers: { s1: 'Synapse' },
  };

  const yesNoQ: YesNoGridQuestion = {
    questionType: 'yes_no_grid',
    certification: 'DP-900',
    topic: 'core data concepts',
    explanation: 'Explicação secreta yes/no',
    questionText: 'Julgue as afirmações:',
    statements: [{ id: 'st1', text: 'Afirmação 1' }],
    correctAnswers: { st1: 'Yes' },
  };

  const dndQ: DragDropQuestion = {
    questionType: 'drag_and_drop',
    certification: 'DP-900',
    topic: 'relational data',
    explanation: 'Explicação secreta DND',
    questionText: 'Mapeie as opções:',
    items: [{ id: 'i1', text: 'Item 1' }],
    targets: [{ id: 't1', label: 'Target 1' }],
    correctMapping: { t1: 'i1' },
  };

  it('sanitizes single_choice by removing correctAnswers and explanation', () => {
    const sanitized = sanitizeQuestion(singleQ);
    expect((sanitized as any).correctAnswers).toBeUndefined();
    expect((sanitized as any).explanation).toBeUndefined();
    expect(sanitized.questionText).toBe(singleQ.questionText);
    expect((sanitized as any).options).toHaveLength(2);
  });

  it('sanitizes multiple_choice by removing correctAnswers and explanation', () => {
    const sanitized = sanitizeQuestion(multiQ);
    expect((sanitized as any).correctAnswers).toBeUndefined();
    expect((sanitized as any).explanation).toBeUndefined();
  });

  it('sanitizes dropdown by removing correctAnswers and explanation', () => {
    const sanitized = sanitizeQuestion(dropQ);
    expect((sanitized as any).correctAnswers).toBeUndefined();
    expect((sanitized as any).explanation).toBeUndefined();
  });

  it('sanitizes yes_no_grid by removing correctAnswers and explanation', () => {
    const sanitized = sanitizeQuestion(yesNoQ);
    expect((sanitized as any).correctAnswers).toBeUndefined();
    expect((sanitized as any).explanation).toBeUndefined();
  });

  it('sanitizes drag_and_drop by removing correctMapping and explanation', () => {
    const sanitized = sanitizeQuestion(dndQ);
    expect((sanitized as any).correctMapping).toBeUndefined();
    expect((sanitized as any).explanation).toBeUndefined();
  });

  it('strips sourceQuestionNumber, needsReview, reviewNote and verifiedByAdmin for non-admin users', () => {
    const questionWithAdminDebug: SingleChoiceQuestion = {
      ...singleQ,
      sourceQuestionNumber: 142,
      needsReview: true,
      reviewNote: 'Revisar gabarito',
      verifiedByAdmin: true,
    };

    const sanitized = sanitizeQuestion(questionWithAdminDebug, { includeAdminDebug: false });
    expect(sanitized.sourceQuestionNumber).toBeUndefined();
    expect(sanitized.needsReview).toBeUndefined();
    expect(sanitized.reviewNote).toBeUndefined();
    expect(sanitized.verifiedByAdmin).toBeUndefined();
  });

  it('preserves sourceQuestionNumber, needsReview and verifiedByAdmin for verified admin users', () => {
    const questionWithAdminDebug: SingleChoiceQuestion = {
      ...singleQ,
      sourceQuestionNumber: 142,
      needsReview: true,
      reviewNote: 'Revisar gabarito',
      verifiedByAdmin: true,
    };

    const sanitized = sanitizeQuestion(questionWithAdminDebug, { includeAdminDebug: true });
    expect(sanitized.sourceQuestionNumber).toBe(142);
    expect(sanitized.needsReview).toBe(true);
    expect(sanitized.reviewNote).toBe('Revisar gabarito');
    expect(sanitized.verifiedByAdmin).toBe(true);
    // Still protects answers in sanitized output
    expect((sanitized as any).correctAnswers).toBeUndefined();
  });
});

