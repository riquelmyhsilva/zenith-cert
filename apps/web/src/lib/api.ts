import { auth } from './firebase';
import type { Question, SanitizedQuestion, ExamAttempt } from '@zenith-cert/shared';

const FUNCTIONS_BASE_URL = import.meta.env.VITE_FUNCTIONS_URL || '/api';

/**
 * Obtém o Firebase ID Token do usuário atual
 */
export async function getAuthHeader(): Promise<Record<string, string>> {
  if (!auth.currentUser) {
    throw new Error('Usuário não autenticado no Firebase Auth.');
  }
  const token = await auth.currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface GetExamSessionParams {
  certification?: string;
  mode?: 'official' | 'study' | 'full';
  count?: number;
  topic?: string | null;
  onlyValidated?: boolean;
}

export interface GetExamSessionResponse {
  questions: (Question | SanitizedQuestion)[];
  mode: 'official' | 'study' | 'full';
  certification: string;
  total: number;
}

/**
 * Requisita uma sessão de exame gerada e sanitizada pelo backend seguro
 */
export async function getExamSessionApi(
  params: GetExamSessionParams = {}
): Promise<GetExamSessionResponse> {
  const headers = await getAuthHeader();
  const url = `${FUNCTIONS_BASE_URL}/getExamSession`;

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      certification: params.certification || 'DP-900',
      mode: params.mode || 'official',
      count: params.count || 40,
      topic: params.topic || null,
      onlyValidated: Boolean(params.onlyValidated),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Falha na requisição getExamSession (${response.status})`);
  }

  return response.json();
}

export interface SubmitExamAttemptPayload {
  attemptId?: string;
  certification?: string;
  mode?: 'official' | 'study' | 'full';
  timeSpentSeconds: number;
  questionIds: string[];
  userAnswers: Record<string | number, any>;
}

export interface SubmitExamAttemptResponse {
  attempt: ExamAttempt;
  solvedQuestions: Question[];
}

/**
 * Submete as respostas do exame para correção segura e persistência via Cloud Function
 */
export async function submitExamAttemptApi(
  payload: SubmitExamAttemptPayload
): Promise<SubmitExamAttemptResponse> {
  const headers = await getAuthHeader();
  const url = `${FUNCTIONS_BASE_URL}/submitExamAttempt`;

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Falha na requisição submitExamAttempt (${response.status})`);
  }

  return response.json();
}
