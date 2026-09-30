import { describe, it, expect } from 'vitest';
import {
  feedbackCategorySchema,
  questionFeedbackSchema,
  FEEDBACK_CATEGORIES,
} from '@zenith-cert/shared';

describe('Feedback Schemas & Categories (@zenith-cert/shared)', () => {
  it('validates all 5 expected feedback categories', () => {
    const validCategories = ['formatting', 'question_text', 'image', 'answer', 'other'];

    validCategories.forEach((cat) => {
      const result = feedbackCategorySchema.safeParse(cat);
      expect(result.success).toBe(true);
    });

    const invalid = feedbackCategorySchema.safeParse('unknown_cat');
    expect(invalid.success).toBe(false);
  });

  it('contains 5 descriptive category options with human-readable labels', () => {
    expect(FEEDBACK_CATEGORIES).toHaveLength(5);
    const categoryIds = FEEDBACK_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toEqual(['formatting', 'question_text', 'image', 'answer', 'other']);

    FEEDBACK_CATEGORIES.forEach((cat) => {
      expect(cat.label).toBeTruthy();
      expect(cat.description).toBeTruthy();
    });
  });

  it('validates a complete valid feedback document', () => {
    const validDoc = {
      questionId: 'q-dp900-101',
      category: 'answer',
      description: 'O gabarito oficial aponta a alternativa B, mas a documentação indica A.',
      reportedBy: 'user-uid-123',
      reportedByEmail: 'student@example.com',
      createdAt: new Date(),
      solved: false,
      solvedAt: null,
      solvedBy: null,
    };

    const parsed = questionFeedbackSchema.safeParse(validDoc);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.solved).toBe(false);
      expect(parsed.data.category).toBe('answer');
    }
  });

  it('rejects feedback without questionId or with empty questionId', () => {
    const invalidDoc = {
      questionId: '',
      category: 'formatting',
      reportedBy: 'user-uid-123',
      createdAt: new Date(),
    };

    const parsed = questionFeedbackSchema.safeParse(invalidDoc);
    expect(parsed.success).toBe(false);
  });

  it('rejects feedback without reportedBy', () => {
    const invalidDoc = {
      questionId: 'q-dp900-101',
      category: 'formatting',
      reportedBy: '',
      createdAt: new Date(),
    };

    const parsed = questionFeedbackSchema.safeParse(invalidDoc);
    expect(parsed.success).toBe(false);
  });

  it('rejects description longer than 2000 characters', () => {
    const invalidDoc = {
      questionId: 'q-dp900-101',
      category: 'formatting',
      description: 'a'.repeat(2001),
      reportedBy: 'user-123',
      createdAt: new Date(),
    };

    const parsed = questionFeedbackSchema.safeParse(invalidDoc);
    expect(parsed.success).toBe(false);
  });
});
