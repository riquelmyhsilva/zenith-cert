import { z } from "zod";

/**
 * Base Question Schema
 */
export const baseSchema = z.object({
  id: z.string().optional(),
  certification: z.string(),
  topic: z.string(),
  explanation: z.string().optional().default(""),
  questionText: z.string(),
  imageUrl: z.string().url().optional(),
  imageAlt: z.string().optional(),
  scenarioText: z.string().optional(),
  scenarioStep: z.string().optional(),
  sourceQuestionNumber: z.number().optional(),
  aiConfidence: z.number().optional(),
  aiNote: z.string().optional(),
  needsReview: z.boolean().optional(),
  reviewNote: z.string().optional(),
  verifiedByAdmin: z.boolean().optional(),
  updatedAt: z.string().optional(),
  updatedBy: z.string().optional(),
});

/**
 * 1. Single Choice Question Schema
 */
export const singleChoiceSchema = baseSchema.extend({
  questionType: z.literal("single_choice"),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
    })
  ).min(2),
  correctAnswers: z.array(z.string()).length(1).optional(),
});

/**
 * 2. Multiple Choice Question Schema
 */
export const multipleChoiceSchema = baseSchema.extend({
  questionType: z.literal("multiple_choice"),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
    })
  ).min(2),
  correctAnswers: z.array(z.string()).min(2).optional(),
});

/**
 * 3. Dropdown Question Schema
 */
export const dropdownSchema = baseSchema.extend({
  questionType: z.literal("dropdown"),
  slots: z.array(
    z.object({
      id: z.string(),
      options: z.array(z.string()),
    })
  ),
  correctAnswers: z.record(z.string(), z.string()).optional(), // { slotId: opção correta }
});

/**
 * 4. Yes/No Grid Matrix Question Schema
 */
export const yesNoGridSchema = baseSchema.extend({
  questionType: z.literal("yes_no_grid"),
  statements: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
    })
  ),
  correctAnswers: z.record(z.string(), z.enum(["Yes", "No"])).optional(), // { statementId: "Yes" | "No" }
});

/**
 * 5. Drag and Drop Question Schema
 */
export const dragDropItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  allowReuse: z.boolean().optional(),
  maxUses: z.number().int().positive().optional(),
});

export const dragDropSchema = baseSchema.extend({
  questionType: z.literal("drag_and_drop"),
  items: z.array(dragDropItemSchema),
  targets: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
    })
  ),
  correctMapping: z.record(z.string(), z.string()).optional(), // { targetId: itemId }
  allowReuse: z.boolean().optional(),
});

export type DragDropItem = z.infer<typeof dragDropItemSchema>;

export interface DragDropItemLike {
  id: string;
  text?: string;
  allowReuse?: boolean;
  maxUses?: number;
}

export interface DragDropQuestionLike {
  allowReuse?: boolean;
  items?: DragDropItemLike[];
  targets?: Array<{ id: string; label?: string }>;
}

/**
 * Calculates the maximum allowed uses for a draggable item.
 * - If item.maxUses is explicitly set, returns item.maxUses.
 * - If item.allowReuse is explicitly true, returns Infinity.
 * - If item.allowReuse is explicitly false, returns 1.
 * - If question.allowReuse is explicitly true, returns Infinity.
 * - If question.allowReuse is explicitly false, returns 1.
 * - Resilient fallback: If question has more targets than items (targets.length > items.length),
 *   default to Infinity so M > N questions are never deadlocked.
 * - Otherwise defaults to 1 (single-use).
 */
export function getItemMaxUses(
  question?: DragDropQuestionLike | null,
  item?: DragDropItemLike | null
): number {
  if (!item) return 1;
  if (typeof item.maxUses === "number" && item.maxUses > 0) {
    return item.maxUses;
  }
  if (item.allowReuse === true) {
    return Infinity;
  }
  if (item.allowReuse === false) {
    return 1;
  }
  if (question?.allowReuse === true) {
    return Infinity;
  }
  if (question?.allowReuse === false) {
    return 1;
  }
  if (
    Array.isArray(question?.targets) &&
    Array.isArray(question?.items) &&
    question.targets.length > question.items.length
  ) {
    return Infinity;
  }
  return 1;
}

export function isItemReusable(
  question?: DragDropQuestionLike | null,
  item?: DragDropItemLike | null
): boolean {
  return getItemMaxUses(question, item) > 1;
}

/**
 * Discriminated Union of all 5 Question Types
 */
export const questionSchema = z.discriminatedUnion("questionType", [
  singleChoiceSchema,
  multipleChoiceSchema,
  dropdownSchema,
  yesNoGridSchema,
  dragDropSchema,
]);

/**
 * TypeScript Type Definitions
 */
export type SingleChoiceQuestion = z.infer<typeof singleChoiceSchema>;
export type MultipleChoiceQuestion = z.infer<typeof multipleChoiceSchema>;
export type DropdownQuestion = z.infer<typeof dropdownSchema>;
export type YesNoGridQuestion = z.infer<typeof yesNoGridSchema>;
export type DragDropQuestion = z.infer<typeof dragDropSchema>;
export type Question = z.infer<typeof questionSchema>;
export type QuestionType = Question["questionType"];

/**
 * Sanitized Question Type (Gabarito e explicações removidos para modo oficial seguro)
 */
export type SanitizedQuestion =
  | (Omit<SingleChoiceQuestion, "correctAnswers" | "explanation"> & {
      correctAnswers?: string[];
      explanation?: string;
    })
  | (Omit<MultipleChoiceQuestion, "correctAnswers" | "explanation"> & {
      correctAnswers?: string[];
      explanation?: string;
    })
  | (Omit<DropdownQuestion, "correctAnswers" | "explanation"> & {
      correctAnswers?: Record<string, string>;
      explanation?: string;
    })
  | (Omit<YesNoGridQuestion, "correctAnswers" | "explanation"> & {
      correctAnswers?: Record<string, "Yes" | "No">;
      explanation?: string;
    })
  | (Omit<DragDropQuestion, "correctMapping" | "explanation"> & {
      correctMapping?: Record<string, string>;
      explanation?: string;
    });

export interface SanitizeOptions {
  includeAdminDebug?: boolean;
}

/**
 * Helper function to safely strip correct answers and explanations on server
 * When includeAdminDebug is false (default), also strips administrative debug fields (sourceQuestionNumber, review notes)
 */
export function sanitizeQuestion(q: Question, options: SanitizeOptions = {}): SanitizedQuestion {
  const base = {
    id: q.id,
    certification: q.certification,
    topic: q.topic,
    questionText: q.questionText,
    imageUrl: q.imageUrl,
    imageAlt: q.imageAlt,
    scenarioText: q.scenarioText,
    scenarioStep: q.scenarioStep,
    sourceQuestionNumber: options.includeAdminDebug ? q.sourceQuestionNumber : undefined,
    aiConfidence: options.includeAdminDebug ? q.aiConfidence : undefined,
    aiNote: options.includeAdminDebug ? q.aiNote : undefined,
    needsReview: options.includeAdminDebug ? q.needsReview : undefined,
    reviewNote: options.includeAdminDebug ? q.reviewNote : undefined,
    verifiedByAdmin: options.includeAdminDebug ? q.verifiedByAdmin : undefined,
  };

  switch (q.questionType) {
    case "single_choice":
      return {
        ...base,
        questionType: "single_choice",
        options: q.options,
      };
    case "multiple_choice":
      return {
        ...base,
        questionType: "multiple_choice",
        options: q.options,
      };
    case "dropdown":
      return {
        ...base,
        questionType: "dropdown",
        slots: q.slots,
      };
    case "yes_no_grid":
      return {
        ...base,
        questionType: "yes_no_grid",
        statements: q.statements,
      };
    case "drag_and_drop":
      return {
        ...base,
        questionType: "drag_and_drop",
        items: q.items,
        targets: q.targets,
        allowReuse: q.allowReuse,
      };
  }
}

/**
 * User Answer Map type
 */
export type UserAnswerValue =
  | string // single_choice
  | string[] // multiple_choice
  | Record<string, string> // dropdown or drag_and_drop
  | Record<string, "Yes" | "No">; // yes_no_grid

export type UserAnswersMap = Record<number, UserAnswerValue>;

/**
 * Exam Configuration & Stats Types
 */
export interface ExamConfig {
  mode: "official" | "study" | "full";
  timeLimitMinutes: number;
  certification?: string;
  topic?: string | null;
  count?: number;
  isDebugMode?: boolean;
  onlyValidated?: boolean;
  avoidRepeats?: boolean;
}

export interface TopicStat {
  name: string;
  total: number;
  correct: number;
}

export interface ExamAttempt {
  id?: string;
  attemptId?: string;
  userId?: string;
  certification: string;
  mode: "official" | "study" | "full";
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
  scaledScore: number;
  passed: boolean;
  timeSpentSeconds: number;
  topicBreakdown: Record<string, TopicStat>;
  questionIds?: string[];
  userAnswers?: Record<string, any>;
  createdAt?: string;
}

/**
 * Question History Types (Rastreamento de Questões Respondidas e Minimização de Repetição)
 */
export interface QuestionHistoryEntry {
  questionId: string;
  timesAnswered: number;
  lastAnsweredAt: string;
  lastIsCorrect?: boolean;
  certification?: string;
  topic?: string;
}

export type QuestionHistoryMap = Record<string, QuestionHistoryEntry>;

export interface ExamSubmissionResponse {
  attempt: ExamAttempt;
  solvedQuestions: Question[];
}

/**
 * Review Item Schema and Types (Área de Revisão / Caderno de Erros)
 */
export const reviewItemStatusSchema = z.enum(["pending", "resolved"]);
export type ReviewItemStatus = z.infer<typeof reviewItemStatusSchema>;

export const reviewItemSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  questionId: z.string(),
  certification: z.string().optional().default("DP-900"),
  topic: z.string(),
  questionText: z.string(),
  imageUrl: z.string().url().optional(),
  imageAlt: z.string().optional(),
  questionType: z.enum(["single_choice", "multiple_choice", "dropdown", "yes_no_grid", "drag_and_drop"]),
  flagged_for_review: z.boolean().optional().default(true),
  status: reviewItemStatusSchema.optional().default("pending"),
  flaggedAt: z.string(),
  resolvedAt: z.string().nullable().optional(),
  lastAttemptAt: z.string().nullable().optional(),
  lastAnswer: z.any().optional(),
  lastIsCorrect: z.boolean().nullable().optional(),
  attemptsCount: z.number().optional().default(0),
  sourceQuestionNumber: z.number().optional(),
  questionSnapshot: questionSchema.optional(),
});


export interface ReviewItem {
  id?: string;
  userId: string;
  questionId: string;
  certification?: string;
  topic: string;
  questionText: string;
  imageUrl?: string;
  imageAlt?: string;
  questionType: QuestionType;
  flagged_for_review?: boolean;
  status?: ReviewItemStatus;
  flaggedAt: string;
  resolvedAt?: string | null;
  lastAttemptAt?: string | null;
  lastAnswer?: UserAnswerValue | null;
  lastIsCorrect?: boolean | null;
  attemptsCount?: number;
  sourceQuestionNumber?: number;
  questionSnapshot?: Question;
}


export interface ReviewFilterOptions {
  status?: "all" | "pending" | "resolved";
  topic?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Result structure for client-side question validation
 */
export interface QuestionValidationResult {
  success: boolean;
  errors: Record<string, string>;
  data?: Question;
}

/**
 * Validates a question data draft against Zod schema and enforces referential integrity rules:
 * - Checks required text fields (questionText, topic)
 * - Checks options existence and non-empty text
 * - Checks correctAnswers cardinality (single_choice: 1, multiple_choice: >= 2)
 * - Checks referential integrity (every correctAnswers id exists in options)
 */
export function validateQuestionData(rawQuestion: unknown): QuestionValidationResult {
  const errors: Record<string, string> = {};

  if (!rawQuestion || typeof rawQuestion !== "object") {
    return {
      success: false,
      errors: { _general: "Dados da questão inválidos ou ausentes." },
    };
  }

  const q = rawQuestion as Record<string, any>;

  // Enunciado
  if (!q.questionText || typeof q.questionText !== "string" || !q.questionText.trim()) {
    errors.questionText = "O enunciado da questão é obrigatório.";
  }

  // Tópico
  if (!q.topic || typeof q.topic !== "string" || !q.topic.trim()) {
    errors.topic = "O tópico da questão é obrigatório.";
  }

  // Type specific validations for single_choice & multiple_choice
  if (q.questionType === "single_choice" || q.questionType === "multiple_choice") {
    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.options = "A questão deve conter no mínimo 2 alternativas.";
    } else {
      q.options.forEach((opt: any, idx: number) => {
        if (!opt || typeof opt.text !== "string" || !opt.text.trim()) {
          errors[`options.${idx}.text`] = `O texto da alternativa ${String.fromCharCode(65 + idx)} não pode estar vazio.`;
        }
      });
    }

    if (!Array.isArray(q.correctAnswers) || q.correctAnswers.length === 0) {
      errors.correctAnswers = "Selecione pelo menos uma alternativa como correta no gabarito.";
    } else {
      if (q.questionType === "single_choice" && q.correctAnswers.length !== 1) {
        errors.correctAnswers = "Questões de escolha única devem ter exatamente 1 alternativa correta.";
      }
      if (q.questionType === "multiple_choice" && q.correctAnswers.length < 2) {
        errors.correctAnswers = "Questões de múltipla escolha devem ter 2 ou mais alternativas corretas.";
      }

      // Referential integrity: every id in correctAnswers must exist in options
      if (Array.isArray(q.options)) {
        const optionIds = new Set(q.options.map((o: any) => o?.id));
        const invalidAnswers = q.correctAnswers.filter((ansId: string) => !optionIds.has(ansId));
        if (invalidAnswers.length > 0) {
          errors.correctAnswers = "O gabarito referencia alternativas inexistentes.";
        }
      }
    }
  }

  // Type specific validations for dropdown
  if (q.questionType === "dropdown") {
    if (!Array.isArray(q.slots) || q.slots.length === 0) {
      errors.slots = "A questão deve conter no mínimo 1 lacuna (slot).";
    } else {
      const correctAnswers = q.correctAnswers || {};
      q.slots.forEach((slot: any, sIdx: number) => {
        if (!slot || !Array.isArray(slot.options) || slot.options.length < 2) {
          errors[`slots.${sIdx}.options`] = `A lacuna #${sIdx + 1} deve conter no mínimo 2 opções.`;
        } else {
          slot.options.forEach((opt: any, oIdx: number) => {
            if (typeof opt !== "string" || !opt.trim()) {
              errors[`slots.${sIdx}.options.${oIdx}`] = `O texto da opção ${oIdx + 1} da lacuna #${sIdx + 1} não pode estar vazio.`;
            }
          });
        }

        const slotCorrect = correctAnswers[slot?.id];
        if (!slotCorrect || typeof slotCorrect !== "string" || !slotCorrect.trim()) {
          errors[`correctAnswers.${slot?.id}`] = `Selecione a opção correta para a lacuna #${sIdx + 1}.`;
        } else if (Array.isArray(slot.options)) {
          // Referential integrity: correct answer must be in slot.options
          if (!slot.options.includes(slotCorrect)) {
            errors[`correctAnswers.${slot?.id}`] = `A resposta correta selecionada não consta entre as opções da lacuna #${sIdx + 1}.`;
          }
        }
      });
    }
  }

  // Type specific validations for yes_no_grid
  if (q.questionType === "yes_no_grid") {
    if (!Array.isArray(q.statements) || q.statements.length === 0) {
      errors.statements = "A questão deve conter no mínimo 1 afirmação.";
    } else {
      const correctAnswers = q.correctAnswers || {};
      q.statements.forEach((stmt: any, sIdx: number) => {
        if (!stmt || typeof stmt.text !== "string" || !stmt.text.trim()) {
          errors[`statements.${sIdx}.text`] = `O texto da afirmação #${sIdx + 1} não pode estar vazio.`;
        }

        const choice = correctAnswers[stmt?.id];
        if (choice !== "Yes" && choice !== "No") {
          errors[`correctAnswers.${stmt?.id}`] = `Defina o gabarito (Sim ou Não) para a afirmação #${sIdx + 1}.`;
        }
      });
    }
  }

  // Type specific validations for drag_and_drop
  if (q.questionType === "drag_and_drop") {
    if (!Array.isArray(q.items) || q.items.length === 0) {
      errors.items = "A questão deve conter no mínimo 1 item arrastável.";
    } else {
      q.items.forEach((item: any, iIdx: number) => {
        if (!item || typeof item.text !== "string" || !item.text.trim()) {
          errors[`items.${iIdx}.text`] = `O texto do item #${iIdx + 1} não pode estar vazio.`;
        }
      });
    }

    if (!Array.isArray(q.targets) || q.targets.length === 0) {
      errors.targets = "A questão deve conter no mínimo 1 área de destino (target).";
    } else {
      const correctMapping = q.correctMapping || {};
      const itemIds = new Set(Array.isArray(q.items) ? q.items.map((i: any) => i?.id) : []);

      q.targets.forEach((target: any, tIdx: number) => {
        if (!target || typeof target.label !== "string" || !target.label.trim()) {
          errors[`targets.${tIdx}.label`] = `O rótulo do destino #${tIdx + 1} não pode estar vazio.`;
        }

        const assignedItemId = correctMapping[target?.id];
        if (!assignedItemId || typeof assignedItemId !== "string" || !assignedItemId.trim()) {
          errors[`correctMapping.${target?.id}`] = `Selecione o item correto para o destino '${target?.label || '#' + (tIdx + 1)}'.`;
        } else if (!itemIds.has(assignedItemId)) {
          // Referential integrity: mapped item ID must exist in items
          errors[`correctMapping.${target?.id}`] = `O gabarito referencia um item inexistente para o destino '${target?.label || '#' + (tIdx + 1)}'.`;
        }
      });
    }
  }

  // Zod schema parsing
  const parseResult = questionSchema.safeParse(rawQuestion);
  if (!parseResult.success) {
    parseResult.error.issues.forEach((issue) => {
      const path = issue.path.join(".") || "_general";
      if (!errors[path]) {
        errors[path] = issue.message;
      }
    });
  }

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      errors,
    };
  }

  return {
    success: true,
    errors: {},
    data: parseResult.data as Question,
  };
}

/**
 * Checks if a question is eligible under the "validated or not marked for review" filter.
 * Rules:
 * 1. Any question marked for review (needsReview === true) is strictly EXCLUDED.
 * 2. Questions that are validated (verifiedByAdmin === true) or not marked for review (!needsReview) are INCLUDED.
 */
export function isValidatedOrNotReview(question: Question): boolean {
  if (question.needsReview === true) {
    return false;
  }
  return question.verifiedByAdmin === true || !question.needsReview;
}

/**
 * Returns a stable, canonical question identifier for review items and history tracking.
 */
export function getQuestionKey(q: Question, fallbackIndex = 0): string {
  if (q.id && String(q.id).trim().length > 0) {
    return String(q.id).trim();
  }
  if (q.sourceQuestionNumber !== undefined && q.sourceQuestionNumber !== null) {
    return `q_src_${q.sourceQuestionNumber}_${q.certification || 'DP-900'}`;
  }
  const cleanSnippet = (q.questionText || '')
    .slice(0, 32)
    .replace(/[^a-zA-Z0-9]/g, '_')
    .toLowerCase();
  return `q_${fallbackIndex}_${q.certification || 'DP-900'}_${cleanSnippet}`;
}


