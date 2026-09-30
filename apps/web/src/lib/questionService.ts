import { doc, getDoc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from './firebase';
import { questionSchema, type Question } from '@zenith-cert/shared';

/**
 * Atualiza o status de revisão (needsReview) de uma questão no Firestore.
 */
export async function updateQuestionNeedsReview(
  questionId: string,
  needsReview: boolean
): Promise<void> {
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const cleanId = String(questionId || '').trim();
  if (!cleanId) {
    throw new Error('ID da questão não fornecido para atualização.');
  }

  const docRef = doc(db, 'questions', cleanId);
  await updateDoc(docRef, {
    needsReview,
  });
}

/**
 * Atualiza o status de curadoria humana / validação (verifiedByAdmin) de uma questão no Firestore,
 * registrando metadados de auditoria (updatedAt, updatedBy).
 */
export async function updateQuestionVerifiedStatus(
  questionId: string,
  verifiedByAdmin: boolean,
  authorEmailOrUid?: string
): Promise<void> {
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const cleanId = String(questionId || '').trim();
  if (!cleanId) {
    throw new Error('ID da questão não fornecido para atualização.');
  }

  const docRef = doc(db, 'questions', cleanId);
  await updateDoc(docRef, {
    verifiedByAdmin,
    updatedAt: new Date().toISOString(),
    updatedBy: authorEmailOrUid || 'admin',
  });
}

/**
 * Busca uma questão completa diretamente pelo ID no Firestore.
 */
export async function getQuestionById(questionId: string): Promise<Question | null> {
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const cleanId = String(questionId || '').trim();
  if (!cleanId) return null;

  const docRef = doc(db, 'questions', cleanId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const rawData = { id: docSnap.id, ...docSnap.data() };
  const parseResult = questionSchema.safeParse(rawData);
  if (!parseResult.success) {
    console.warn(`[questionService] Erro de validação da questão (ID: ${cleanId}):`, parseResult.error.issues);
    return rawData as Question;
  }

  return parseResult.data;
}

/**
 * Atualiza os campos de uma questão no Firestore com auditoria (updatedAt, updatedBy).
 */
export async function updateQuestionData(
  questionId: string,
  updatedFields: Partial<Question>,
  authorEmailOrUid: string
): Promise<void> {
  if (!db) {
    throw new Error('Instância do Firestore não disponível.');
  }

  const cleanId = String(questionId || '').trim();
  if (!cleanId) {
    throw new Error('ID da questão não fornecido para atualização.');
  }

  const payload: Record<string, any> = {
    ...updatedFields,
    updatedAt: new Date().toISOString(),
    updatedBy: authorEmailOrUid || 'admin',
  };
  delete payload.id;

  // Explicitly delete imageUrl / imageAlt from Firestore document when not present or empty
  if (!payload.imageUrl) {
    payload.imageUrl = deleteField();
  }
  if (!payload.imageAlt) {
    payload.imageAlt = deleteField();
  }

  const docRef = doc(db, 'questions', cleanId);
  await updateDoc(docRef, payload);
}

