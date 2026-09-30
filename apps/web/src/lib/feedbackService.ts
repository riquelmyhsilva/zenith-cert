import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import type { FeedbackCategory, SubmitFeedbackInput } from '@zenith-cert/shared';

/**
 * Submete um relato de erro / feedback sobre uma questão para a coleção `feedbacks` no Firestore.
 */
export async function submitQuestionFeedback({
  questionId,
  category,
  description = '',
}: SubmitFeedbackInput): Promise<string> {
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Usuário precisa estar autenticado para relatar erros em questões.');
  }

  const cleanQuestionId = String(questionId || '').trim();
  if (!cleanQuestionId) {
    throw new Error('ID da questão não fornecido para o relato de erro.');
  }

  const feedbacksCol = collection(db, 'feedbacks');
  const payload: Record<string, any> = {
    questionId: cleanQuestionId,
    category,
    description: description ? description.trim() : '',
    reportedBy: currentUser.uid,
    createdAt: serverTimestamp(),
    solved: false,
    solvedAt: null,
    solvedBy: null,
  };

  if (currentUser.email) {
    payload.reportedByEmail = currentUser.email;
  }

  const docRef = await addDoc(feedbacksCol, payload);
  return docRef.id;
}
