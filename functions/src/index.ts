import { onRequest } from "firebase-functions/v2/https";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import {
  questionSchema,
  sanitizeQuestion,
  getExamDefinition,
  matchQuestionTopic,
  isValidatedOrNotReview,
  type Question,
  type SanitizedQuestion,
} from "@zenith-cert/shared";
import { gradeExamSubmission } from "./grading/examGrader.js";
import { z } from "zod";
import type { Request, Response } from "express";

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();
const auth = getAuth();

// Domínios autorizados para chamadas Cross-Origin (CORS)
const ALLOWED_ORIGINS = [
  "https://zenith-cert.web.app",
  "https://zenith-cert.firebaseapp.com",
  "http://localhost:5173",
  "http://localhost:4173",
];

/**
 * Aplica cabeçalhos CORS restritos e valida o token JWT do Firebase Auth
 */
async function authenticateRequest(req: Request, res: Response): Promise<DecodedIdToken | null> {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGINS[0]);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return null;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Não autorizado: Token de autenticação ausente." });
    return null;
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    const decoded = await auth.verifyIdToken(idToken);
    return decoded;
  } catch (err: any) {
    console.warn("[Auth] Token JWT inválido ou expirado:", err.message);
    res.status(401).json({ error: "Não autorizado: Sessão inválida ou expirada." });
    return null;
  }
}

/**
 * Endpoint 1: Obter sessão de exame balanceada e sanitizada no modo oficial
 */
export const getExamSession = onRequest({ cors: false }, async (req, res) => {
  const user = await authenticateRequest(req, res);
  if (!user && req.method === "OPTIONS") return;
  if (!user) return;

  if (req.method !== "POST" && req.method !== "GET") {
    res.status(405).json({ error: "Método não permitido." });
    return;
  }

  const querySchema = z.object({
    certification: z.string().max(50).default("DP-900"),
    mode: z.enum(["official", "study", "full"]).default("official"),
    count: z.coerce.number().int().min(1).max(500).optional(),
    topic: z.string().max(100).optional().nullable(),
    onlyValidated: z.coerce.boolean().optional(),
    avoidRepeats: z.coerce.boolean().optional().default(true),
    answeredQuestionIds: z.array(z.string()).optional(),
  });

  const params = req.method === "POST" ? req.body : req.query;
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    res.status(400).json({ error: "Parâmetros inválidos.", details: parsed.error.issues });
    return;
  }

  const { certification, mode, topic, onlyValidated, avoidRepeats, answeredQuestionIds } = parsed.data;
  const examDef = getExamDefinition(certification);
  const count = parsed.data.count || (mode === 'full' ? 500 : (examDef?.officialConfig.questionCount || 40));
  const answeredSet = answeredQuestionIds && answeredQuestionIds.length > 0 ? new Set(answeredQuestionIds) : undefined;

  try {
    const snapshot = await db
      .collection("questions")
      .where("certification", "==", certification)
      .get();

    const loadedQuestions: Question[] = [];
    snapshot.forEach((docSnap) => {
      const parseResult = questionSchema.safeParse({ id: docSnap.id, ...docSnap.data() });
      if (parseResult.success) {
        loadedQuestions.push(parseResult.data);
      }
    });

    if (loadedQuestions.length === 0) {
      res.status(404).json({ error: "Nenhuma questão encontrada para a certificação informada." });
      return;
    }

    let filtered = [...loadedQuestions];
    if (onlyValidated) {
      filtered = filtered.filter(isValidatedOrNotReview);
    }
    if (topic && topic !== "all") {
      filtered = filtered.filter((q) => (q.topic || "").toLowerCase() === topic.toLowerCase());
    }

    let selected: Question[] = [];
    if (mode === "full") {
      selected = shuffleArray(filtered);
    } else if (topic && topic !== "all" || !examDef || examDef.topics.length === 0) {
      const prioritized = avoidRepeats && answeredSet
        ? prioritizeQuestionsByUnseen(filtered, answeredSet)
        : shuffleArray(filtered);
      selected = prioritized.slice(0, Math.min(count, filtered.length));
    } else {
      const targetTotal = Math.min(count, filtered.length);

      // Distribuição balanceada pelos domínios da certificação cadastrada no registry
      const byTopic: Record<string, Question[]> = {};
      examDef.topics.forEach((t) => {
        byTopic[t.id] = [];
      });

      filtered.forEach((q) => {
        const matched = examDef.topics.find((t) => matchQuestionTopic(q.topic, t));
        if (matched) {
          byTopic[matched.id].push(q);
        }
      });

      // Largest remainder method (Hamilton method) to guarantee exact total count
      const allocations = examDef.topics.map((t) => {
        const exact = targetTotal * t.officialWeight;
        const floor = Math.floor(exact);
        const remainder = exact - floor;
        return { topicId: t.id, floor, remainder };
      });

      const currentAllocated = allocations.reduce((sum, a) => sum + a.floor, 0);
      const needed = targetTotal - currentAllocated;

      const sortedAllocations = [...allocations].sort((a, b) => b.remainder - a.remainder);
      for (let i = 0; i < needed; i++) {
        sortedAllocations[i % sortedAllocations.length].floor += 1;
      }

      allocations.forEach((a) => {
        const list = avoidRepeats && answeredSet
          ? prioritizeQuestionsByUnseen(byTopic[a.topicId] || [], answeredSet)
          : shuffleArray(byTopic[a.topicId] || []);
        selected.push(...list.slice(0, a.floor));
      });

      if (selected.length < targetTotal) {
        const remaining = filtered.filter((q) => !selected.includes(q));
        const prioritizedRemaining = avoidRepeats && answeredSet
          ? prioritizeQuestionsByUnseen(remaining, answeredSet)
          : shuffleArray(remaining);
        selected.push(...prioritizedRemaining.slice(0, targetTotal - selected.length));
      }

      if (selected.length > targetTotal) {
        selected = selected.slice(0, targetTotal);
      }
    }

    const shuffledExam = shuffleArray(selected);

    // No modo oficial, remove gabaritos e explicações no servidor antes de entregar ao navegador
    if (mode === "official") {
      const sanitized: SanitizedQuestion[] = shuffledExam.map((q) => sanitizeQuestion(q));
      res.status(200).json({ questions: sanitized, mode, certification, total: sanitized.length });
    } else {
      res.status(200).json({ questions: shuffledExam, mode, certification, total: shuffledExam.length });
    }
  } catch (err: any) {
    console.error("Erro interno em getExamSession:", err.message);
    res.status(500).json({ error: "Erro interno ao gerar sessão de exame." });
  }
});

const submitExamSchema = z.object({
  attemptId: z.string().max(100).optional(),
  certification: z.string().max(50).default("DP-900"),
  mode: z.enum(["official", "study", "full"]).default("official"),
  timeSpentSeconds: z.number().int().min(0).max(86400).default(0),
  questionIds: z.array(z.string().min(1)).min(1).max(150),
  userAnswers: z.record(z.string(), z.any()),
});

/**
 * Endpoint 2: Submeter tentativa de prova, recuperar questões autênticas do Firestore,
 * corrigir e persistir com Admin SDK associando ao usuário autenticado de forma idempotente.
 */
export const submitExamAttempt = onRequest({ cors: false }, async (req, res) => {
  const user = await authenticateRequest(req, res);
  if (!user && req.method === "OPTIONS") return;
  if (!user) return;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido." });
    return;
  }

  const parseResult = submitExamSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Payload inválido.", details: parseResult.error.issues });
    return;
  }

  const { attemptId, certification, mode, timeSpentSeconds, questionIds, userAnswers } = parseResult.data;

  try {
    // 1. Busca os documentos das questões autênticas no Firestore pelo ID
    const questionDocs = await Promise.all(
      questionIds.map((id) => db.collection("questions").doc(id).get())
    );

    const questions: Question[] = [];
    for (const snap of questionDocs) {
      if (snap.exists) {
        const parsed = questionSchema.safeParse({ id: snap.id, ...snap.data() });
        if (parsed.success) questions.push(parsed.data);
      }
    }

    if (questions.length === 0) {
      res.status(400).json({ error: "Nenhuma questão válida encontrada para os IDs fornecidos." });
      return;
    }

    // Mapear respostas numéricas
    const mappedAnswers: Record<number, any> = {};
    Object.entries(userAnswers).forEach(([k, v]) => {
      mappedAnswers[Number(k)] = v;
    });

    // 2. Correção segura com o gabarito oficial do servidor
    const attemptResult = gradeExamSubmission({
      questions,
      userAnswers: mappedAnswers,
      certification,
      mode,
      timeSpentSeconds,
      userId: user.uid,
    });

    // 3. Persistência idempotente no Firestore com Admin SDK (sobrescrita limpa total)
    const targetDocRef = attemptId
      ? db.collection("exam_attempts").doc(attemptId)
      : db.collection("exam_attempts").doc();

    let originalCreatedAt: any = FieldValue.serverTimestamp();
    if (attemptId) {
      const existingSnap = await targetDocRef.get();
      if (existingSnap.exists) {
        originalCreatedAt = existingSnap.data()?.createdAt || originalCreatedAt;
      }
    }

    await targetDocRef.set({
      ...attemptResult,
      id: targetDocRef.id,
      attemptId: targetDocRef.id,
      userId: user.uid,
      userEmail: user.email || null,
      questionIds,
      userAnswers: mappedAnswers,
      createdAt: originalCreatedAt,
      updatedAt: FieldValue.serverTimestamp(),
    });

    attemptResult.id = targetDocRef.id;
    attemptResult.attemptId = targetDocRef.id;
    attemptResult.questionIds = questionIds;
    attemptResult.userAnswers = mappedAnswers;

    // Retorna a tentativa corrigida e as questões resolvidas para revisão
    res.status(200).json({
      attempt: attemptResult,
      solvedQuestions: questions,
    });
  } catch (err: any) {
    console.error("Erro interno ao processar submissão:", err.message);
    res.status(500).json({ error: "Erro interno ao processar submissão do exame." });
  }
});

function prioritizeQuestionsByUnseen(
  questionsList: Question[],
  answeredSet?: Set<string>,
  shuffle = true
): Question[] {
  if (!answeredSet || answeredSet.size === 0) {
    return shuffle ? shuffleArray(questionsList) : questionsList;
  }
  const unseen: Question[] = [];
  const answered: Question[] = [];
  questionsList.forEach((q) => {
    if (answeredSet.has(q.id || "")) {
      answered.push(q);
    } else {
      unseen.push(q);
    }
  });
  return [
    ...(shuffle ? shuffleArray(unseen) : unseen),
    ...(shuffle ? shuffleArray(answered) : answered),
  ];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
