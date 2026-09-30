import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitQuestionFeedback } from '../lib/feedbackService';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth } from '../lib/firebase';

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ collectionName: name })),
  addDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP_MOCK'),
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'firestore-mock' },
  auth: {
    currentUser: {
      uid: 'user-reporter-456',
      email: 'student@example.com',
    },
  },
}));

describe('feedbackService: submitQuestionFeedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (auth as any).currentUser = {
      uid: 'user-reporter-456',
      email: 'student@example.com',
    };
  });

  it('successfully creates a feedback document in Firestore with auditing fields', async () => {
    (addDoc as any).mockResolvedValueOnce({ id: 'feedback-doc-id-789' });

    const result = await submitQuestionFeedback({
      questionId: 'q-dp900-42',
      category: 'question_text',
      description: 'O texto tem ambiguidade conceitual.',
    });

    expect(result).toBe('feedback-doc-id-789');
    expect(collection).toHaveBeenCalledWith({ type: 'firestore-mock' }, 'feedbacks');
    expect(addDoc).toHaveBeenCalledWith(
      { collectionName: 'feedbacks' },
      {
        questionId: 'q-dp900-42',
        category: 'question_text',
        description: 'O texto tem ambiguidade conceitual.',
        reportedBy: 'user-reporter-456',
        reportedByEmail: 'student@example.com',
        createdAt: 'SERVER_TIMESTAMP_MOCK',
        solved: false,
        solvedAt: null,
        solvedBy: null,
      }
    );
  });

  it('handles optional description correctly and trims whitespace', async () => {
    (addDoc as any).mockResolvedValueOnce({ id: 'feedback-doc-id-999' });

    await submitQuestionFeedback({
      questionId: 'q-dp900-42',
      category: 'image',
      description: '   ',
    });

    expect(addDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        description: '',
      })
    );
  });

  it('throws error if user is unauthenticated', async () => {
    (auth as any).currentUser = null;

    await expect(
      submitQuestionFeedback({
        questionId: 'q-dp900-42',
        category: 'formatting',
      })
    ).rejects.toThrow('Usuário precisa estar autenticado para relatar erros em questões.');

    expect(addDoc).not.toHaveBeenCalled();
  });

  it('throws error if questionId is empty or missing', async () => {
    await expect(
      submitQuestionFeedback({
        questionId: '',
        category: 'formatting',
      })
    ).rejects.toThrow('ID da questão não fornecido para o relato de erro.');

    expect(addDoc).not.toHaveBeenCalled();
  });
});
