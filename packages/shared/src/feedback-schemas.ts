import { z } from "zod";

/**
 * Categorias permitidas de feedback / relato de erro
 */
export const feedbackCategorySchema = z.enum([
  "formatting",
  "question_text",
  "image",
  "answer",
  "other",
]);

export type FeedbackCategory = z.infer<typeof feedbackCategorySchema>;

export interface FeedbackCategoryOption {
  id: FeedbackCategory;
  label: string;
  description: string;
}

export const FEEDBACK_CATEGORIES: FeedbackCategoryOption[] = [
  {
    id: "formatting",
    label: "Formatação / Layout",
    description: "Texto cortado, layout quebrado ou problemas visuais de renderização",
  },
  {
    id: "question_text",
    label: "Erro no enunciado",
    description: "Enunciado ambíguo, incompleto ou com erro gramatical/técnico",
  },
  {
    id: "image",
    label: "Problema na imagem",
    description: "Imagem ausente, incorreta, ilegível ou cortada",
  },
  {
    id: "answer",
    label: "Gabarito incorreto",
    description: "Alternativa correta marcada incorretamente ou justificativa conflitante",
  },
  {
    id: "other",
    label: "Outro motivo",
    description: "Outro problema não categorizado acima",
  },
];

/**
 * Schema para validação do documento de feedback no Firestore
 */
export const questionFeedbackSchema = z.object({
  id: z.string().optional(),
  questionId: z.string().min(1, "ID da questão é obrigatório"),
  category: feedbackCategorySchema,
  description: z.string().max(2000, "A descrição pode ter no máximo 2000 caracteres").optional().default(""),
  reportedBy: z.string().min(1, "UID do usuário é obrigatório"),
  reportedByEmail: z.string().email().optional(),
  createdAt: z.any(),
  solved: z.boolean().default(false),
  solvedAt: z.any().nullable().optional().default(null),
  solvedBy: z.string().nullable().optional().default(null),
});

export type QuestionFeedback = z.infer<typeof questionFeedbackSchema>;

export interface SubmitFeedbackInput {
  questionId: string;
  category: FeedbackCategory;
  description?: string;
}
