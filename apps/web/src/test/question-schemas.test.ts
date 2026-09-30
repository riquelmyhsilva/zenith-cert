import { describe, it, expect } from 'vitest';
import {
  singleChoiceSchema,
  multipleChoiceSchema,
  dropdownSchema,
  yesNoGridSchema,
  dragDropSchema,
  questionSchema,
} from '@zenith-cert/shared';

describe('Zod Question Schemas (@zenith-cert/shared)', () => {
  it('validates a correct single_choice question', () => {
    const validSingle = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Exemplo de explicação.',
      questionText: 'Qual serviço é totalmente gerenciado?',
      options: [
        { id: 'opt1', text: 'Azure SQL Database' },
        { id: 'opt2', text: 'SQL Server em VM' },
      ],
      correctAnswers: ['opt1'],
    };

    const result = questionSchema.safeParse(validSingle);
    expect(result.success).toBe(true);
  });

  it('rejects a malformed single_choice with multiple correct answers', () => {
    const invalidSingle = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Exemplo de explicação.',
      questionText: 'Pergunta com erro de schema',
      options: [
        { id: 'opt1', text: 'Opção 1' },
        { id: 'opt2', text: 'Opção 2' },
      ],
      correctAnswers: ['opt1', 'opt2'], // Inválido para single_choice
    };

    const result = singleChoiceSchema.safeParse(invalidSingle);
    expect(result.success).toBe(false);
  });

  it('validates a correct multiple_choice question', () => {
    const validMulti = {
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Explicação multi choice.',
      questionText: 'Selecione dois serviços NoSQL:',
      options: [
        { id: 'opt1', text: 'Azure Cosmos DB' },
        { id: 'opt2', text: 'Azure Table Storage' },
        { id: 'opt3', text: 'Azure SQL Database' },
      ],
      correctAnswers: ['opt1', 'opt2'],
    };

    const result = multipleChoiceSchema.safeParse(validMulti);
    expect(result.success).toBe(true);
  });

  it('validates a correct dropdown question', () => {
    const validDropdown = {
      questionType: 'dropdown',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Explicação dropdown.',
      questionText: 'Para processamento em lote, use ___.',
      slots: [
        {
          id: 'slot1',
          options: ['Azure Synapse Analytics', 'Azure Event Hubs'],
        },
      ],
      correctAnswers: {
        slot1: 'Azure Synapse Analytics',
      },
    };

    const result = dropdownSchema.safeParse(validDropdown);
    expect(result.success).toBe(true);
  });

  it('validates a correct yes_no_grid question and rejects invalid enum value', () => {
    const validGrid = {
      questionType: 'yes_no_grid',
      certification: 'DP-900',
      topic: 'core data concepts',
      explanation: 'Explicação grid.',
      questionText: 'Para cada afirmação selecione Sim ou Não.',
      statements: [
        { id: 's1', text: 'Normalização reduz redundância.' },
        { id: 's2', text: 'ETL carrega dados antes de transformar.' },
      ],
      correctAnswers: {
        s1: 'Yes',
        s2: 'No',
      },
    };

    expect(yesNoGridSchema.safeParse(validGrid).success).toBe(true);

    const invalidGrid = {
      ...validGrid,
      correctAnswers: {
        s1: 'Talvez', // Inválido (apenas 'Yes' ou 'No')
        s2: 'No',
      },
    };
    expect(yesNoGridSchema.safeParse(invalidGrid).success).toBe(false);
  });

  it('validates a correct drag_and_drop matching question', () => {
    const validDnd = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Explicação drag and drop.',
      questionText: 'Associe a carga de trabalho ao serviço.',
      items: [
        { id: 'i1', text: 'OLTP' },
        { id: 'i2', text: 'OLAP' },
      ],
      targets: [
        { id: 't1', label: 'Azure SQL' },
        { id: 't2', label: 'Azure Synapse' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
      },
    };

    expect(dragDropSchema.safeParse(validDnd).success).toBe(true);
  });

  it('validates drag_and_drop with question-level and item-level allowReuse and maxUses', () => {
    const reusableDnd = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Cada opção pode ser usada mais de uma vez.',
      questionText: 'Associe os tipos de armazenamento aos cenários:',
      allowReuse: true,
      items: [
        { id: 'i1', text: 'Azure Blob Storage', allowReuse: true, maxUses: 3 },
        { id: 'i2', text: 'Azure Table Storage', maxUses: 2 },
      ],
      targets: [
        { id: 't1', label: 'Cenário 1' },
        { id: 't2', label: 'Cenário 2' },
        { id: 't3', label: 'Cenário 3' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i1',
        t3: 'i2',
      },
    };

    expect(dragDropSchema.safeParse(reusableDnd).success).toBe(true);
    expect(questionSchema.safeParse(reusableDnd).success).toBe(true);
  });

  it('validates question with optional updatedAt and updatedBy audit fields', () => {
    const questionWithAudit = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Explicação.',
      questionText: 'Enunciado auditado',
      options: [
        { id: 'opt1', text: 'Opção 1' },
        { id: 'opt2', text: 'Opção 2' },
      ],
      correctAnswers: ['opt1'],
      updatedAt: '2026-08-24T18:00:00.000Z',
      updatedBy: 'admin@zenith.cert',
    };

    const result = questionSchema.safeParse(questionWithAudit);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.updatedAt).toBe('2026-08-24T18:00:00.000Z');
      expect(result.data.updatedBy).toBe('admin@zenith.cert');
    }
  });
});

describe('validateQuestionData function (@zenith-cert/shared)', () => {
  it('successfully validates a valid single_choice question', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const valid = {
      id: 'q1',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Justificativa válida.',
      questionText: 'Enunciado da questão',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: 'Opção B' },
      ],
      correctAnswers: ['opt1'],
    };

    const res = validateQuestionData(valid);
    expect(res.success).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.data?.id).toBe('q1');
  });

  it('rejects empty questionText and empty topic', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const invalid = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: '',
      questionText: '   ',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: 'Opção B' },
      ],
      correctAnswers: ['opt1'],
    };

    const res = validateQuestionData(invalid);
    expect(res.success).toBe(false);
    expect(res.errors.questionText).toBeTruthy();
    expect(res.errors.topic).toBeTruthy();
  });

  it('rejects empty option text', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const invalid = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Enunciado',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: '   ' },
      ],
      correctAnswers: ['opt1'],
    };

    const res = validateQuestionData(invalid);
    expect(res.success).toBe(false);
    expect(res.errors['options.1.text']).toBeTruthy();
  });

  it('rejects single_choice with more than 1 correct answer', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const invalid = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Enunciado',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: 'Opção B' },
      ],
      correctAnswers: ['opt1', 'opt2'],
    };

    const res = validateQuestionData(invalid);
    expect(res.success).toBe(false);
    expect(res.errors.correctAnswers).toContain('exatamente 1');
  });

  it('rejects multiple_choice with fewer than 2 correct answers', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const invalid = {
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'non-relational data',
      questionText: 'Enunciado',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: 'Opção B' },
        { id: 'opt3', text: 'Opção C' },
      ],
      correctAnswers: ['opt1'],
    };

    const res = validateQuestionData(invalid);
    expect(res.success).toBe(false);
    expect(res.errors.correctAnswers).toContain('2 ou mais');
  });

  it('rejects referential integrity violations where correctAnswers points to non-existent option id', async () => {
    const { validateQuestionData } = await import('@zenith-cert/shared');
    const invalid = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Enunciado',
      options: [
        { id: 'opt1', text: 'Opção A' },
        { id: 'opt2', text: 'Opção B' },
      ],
      correctAnswers: ['ghost_option_id'],
    };

    const res = validateQuestionData(invalid);
    expect(res.success).toBe(false);
    expect(res.errors.correctAnswers).toContain('inexistentes');
  });

  describe('validateQuestionData for dropdown, yes_no_grid, and drag_and_drop', () => {
    it('validates a valid dropdown question and enforces referential integrity on correctAnswers', async () => {
      const { validateQuestionData } = await import('@zenith-cert/shared');
      const validDropdown = {
        questionType: 'dropdown',
        certification: 'DP-900',
        topic: 'analytics workloads',
        explanation: 'Explicação.',
        questionText: 'Preencha a lacuna: ___',
        slots: [
          { id: 's1', options: ['Azure Synapse', 'Azure HDInsight'] },
          { id: 's2', options: ['Parquet', 'CSV'] },
        ],
        correctAnswers: {
          s1: 'Azure Synapse',
          s2: 'Parquet',
        },
      };

      const validRes = validateQuestionData(validDropdown);
      expect(validRes.success).toBe(true);

      // Missing answer for slot s2
      const missingAnswer = {
        ...validDropdown,
        correctAnswers: { s1: 'Azure Synapse' },
      };
      const missingRes = validateQuestionData(missingAnswer);
      expect(missingRes.success).toBe(false);
      expect(missingRes.errors['correctAnswers.s2']).toBeTruthy();

      // Referential integrity violation: answer not in options
      const invalidAnswer = {
        ...validDropdown,
        correctAnswers: { s1: 'Azure Synapse', s2: 'JSON' },
      };
      const invalidRes = validateQuestionData(invalidAnswer);
      expect(invalidRes.success).toBe(false);
      expect(invalidRes.errors['correctAnswers.s2']).toContain('não consta entre as opções');

      // Empty option text
      const emptyOpt = {
        ...validDropdown,
        slots: [
          { id: 's1', options: ['Azure Synapse', '   '] },
          { id: 's2', options: ['Parquet', 'CSV'] },
        ],
      };
      const emptyRes = validateQuestionData(emptyOpt);
      expect(emptyRes.success).toBe(false);
      expect(emptyRes.errors['slots.0.options.1']).toBeTruthy();
    });

    it('validates a valid yes_no_grid question and requires non-empty statements and Yes/No answers', async () => {
      const { validateQuestionData } = await import('@zenith-cert/shared');
      const validGrid = {
        questionType: 'yes_no_grid',
        certification: 'DP-900',
        topic: 'core data concepts',
        explanation: 'Explicação.',
        questionText: 'Julgue as afirmações:',
        statements: [
          { id: 'stmt1', text: 'SQL é relacional.' },
          { id: 'stmt2', text: 'Cosmos DB é apenas relacional.' },
        ],
        correctAnswers: {
          stmt1: 'Yes',
          stmt2: 'No',
        },
      };

      const validRes = validateQuestionData(validGrid);
      expect(validRes.success).toBe(true);

      // Missing judgment for stmt2
      const missingGrid = {
        ...validGrid,
        correctAnswers: { stmt1: 'Yes' },
      };
      const missingRes = validateQuestionData(missingGrid);
      expect(missingRes.success).toBe(false);
      expect(missingRes.errors['correctAnswers.stmt2']).toContain('Defina o gabarito');

      // Empty statement text
      const emptyStmt = {
        ...validGrid,
        statements: [
          { id: 'stmt1', text: '   ' },
          { id: 'stmt2', text: 'Cosmos DB é apenas relacional.' },
        ],
      };
      const emptyRes = validateQuestionData(emptyStmt);
      expect(emptyRes.success).toBe(false);
      expect(emptyRes.errors['statements.0.text']).toBeTruthy();
    });

    it('validates a valid drag_and_drop question and enforces referential integrity on correctMapping', async () => {
      const { validateQuestionData } = await import('@zenith-cert/shared');
      const validDnd = {
        questionType: 'drag_and_drop',
        certification: 'DP-900',
        topic: 'relational data',
        explanation: 'Explicação.',
        questionText: 'Associe as cargas:',
        items: [
          { id: 'i1', text: 'OLTP' },
          { id: 'i2', text: 'OLAP' },
        ],
        targets: [
          { id: 't1', label: 'Azure SQL' },
          { id: 't2', label: 'Azure Synapse' },
        ],
        correctMapping: {
          t1: 'i1',
          t2: 'i2',
        },
      };

      const validRes = validateQuestionData(validDnd);
      expect(validRes.success).toBe(true);

      // Missing mapping for target t2
      const missingDnd = {
        ...validDnd,
        correctMapping: { t1: 'i1' },
      };
      const missingRes = validateQuestionData(missingDnd);
      expect(missingRes.success).toBe(false);
      expect(missingRes.errors['correctMapping.t2']).toContain('Selecione o item correto');

      // Referential integrity violation: mapping references non-existent item ID
      const ghostDnd = {
        ...validDnd,
        correctMapping: { t1: 'i1', t2: 'ghost_item_id' },
      };
      const ghostRes = validateQuestionData(ghostDnd);
      expect(ghostRes.success).toBe(false);
      expect(ghostRes.errors['correctMapping.t2']).toContain('item inexistente');

      // Empty item text
      const emptyItem = {
        ...validDnd,
        items: [
          { id: 'i1', text: '' },
          { id: 'i2', text: 'OLAP' },
        ],
      };
      const emptyRes = validateQuestionData(emptyItem);
      expect(emptyRes.success).toBe(false);
      expect(emptyRes.errors['items.0.text']).toBeTruthy();
    });
  });

  describe('Question Image (imageUrl & imageAlt) Support', () => {
    it('validates question with valid imageUrl and imageAlt across schemas', async () => {
      const { questionSchema, sanitizeQuestion } = await import('@zenith-cert/shared');
      const questionWithImage: any = {
        id: 'q-img-1',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'core data concepts',
        questionText: 'Qual é o nome da linguagem na imagem?',
        imageUrl: 'https://firebasestorage.googleapis.com/v0/b/bucket/o/question-images%2Fq1%2Fdiag.png?alt=media',
        imageAlt: 'Diagrama de arquitetura SQL',
        options: [
          { id: 'opt1', text: 'SQL' },
          { id: 'opt2', text: 'Python' },
        ],
        correctAnswers: ['opt1'],
        explanation: 'Esta é uma query SQL.',
      };

      const parseRes = questionSchema.safeParse(questionWithImage);
      expect(parseRes.success).toBe(true);

      // Verify sanitizeQuestion preserves imageUrl and imageAlt for normal users
      const sanitized = sanitizeQuestion(questionWithImage, { includeAdminDebug: false });
      expect(sanitized.imageUrl).toBe(questionWithImage.imageUrl);
      expect(sanitized.imageAlt).toBe(questionWithImage.imageAlt);
      expect((sanitized as any).correctAnswers).toBeUndefined();
    });

    it('rejects invalid non-URL string in imageUrl', async () => {
      const { questionSchema } = await import('@zenith-cert/shared');
      const invalidImageQuestion = {
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'core data concepts',
        questionText: 'Enunciado',
        imageUrl: 'not-a-valid-url',
        options: [
          { id: 'opt1', text: 'A' },
          { id: 'opt2', text: 'B' },
        ],
        correctAnswers: ['opt1'],
      };

      const parseRes = questionSchema.safeParse(invalidImageQuestion);
      expect(parseRes.success).toBe(false);
    });

    it('validates reviewItemSchema with imageUrl', async () => {
      const { reviewItemSchema } = await import('@zenith-cert/shared');
      const reviewItem = {
        id: 'rev-1',
        userId: 'user-123',
        questionId: 'q-img-1',
        certification: 'DP-900',
        topic: 'core data concepts',
        questionText: 'Qual é a linguagem da imagem?',
        imageUrl: 'https://storage.googleapis.com/test.png',
        imageAlt: 'Screenshot de código',
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
      };

      const res = reviewItemSchema.safeParse(reviewItem);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.imageUrl).toBe('https://storage.googleapis.com/test.png');
      }
    });
  });
});


