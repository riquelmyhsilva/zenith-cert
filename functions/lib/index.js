// src/index.ts
import { onRequest } from "firebase-functions/v2/https";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

// ../packages/shared/src/question-schemas.ts
import { z } from "zod";
var baseSchema = z.object({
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
  updatedBy: z.string().optional()
});
var singleChoiceSchema = baseSchema.extend({
  questionType: z.literal("single_choice"),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string()
    })
  ).min(2),
  correctAnswers: z.array(z.string()).length(1).optional()
});
var multipleChoiceSchema = baseSchema.extend({
  questionType: z.literal("multiple_choice"),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string()
    })
  ).min(2),
  correctAnswers: z.array(z.string()).min(2).optional()
});
var dropdownSchema = baseSchema.extend({
  questionType: z.literal("dropdown"),
  slots: z.array(
    z.object({
      id: z.string(),
      options: z.array(z.string())
    })
  ),
  correctAnswers: z.record(z.string(), z.string()).optional()
  // { slotId: opção correta }
});
var yesNoGridSchema = baseSchema.extend({
  questionType: z.literal("yes_no_grid"),
  statements: z.array(
    z.object({
      id: z.string(),
      text: z.string()
    })
  ),
  correctAnswers: z.record(z.string(), z.enum(["Yes", "No"])).optional()
  // { statementId: "Yes" | "No" }
});
var dragDropItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  allowReuse: z.boolean().optional(),
  maxUses: z.number().int().positive().optional()
});
var dragDropSchema = baseSchema.extend({
  questionType: z.literal("drag_and_drop"),
  items: z.array(dragDropItemSchema),
  targets: z.array(
    z.object({
      id: z.string(),
      label: z.string()
    })
  ),
  correctMapping: z.record(z.string(), z.string()).optional(),
  // { targetId: itemId }
  allowReuse: z.boolean().optional()
});
var questionSchema = z.discriminatedUnion("questionType", [
  singleChoiceSchema,
  multipleChoiceSchema,
  dropdownSchema,
  yesNoGridSchema,
  dragDropSchema
]);
function sanitizeQuestion(q, options = {}) {
  const base = {
    id: q.id,
    certification: q.certification,
    topic: q.topic,
    questionText: q.questionText,
    imageUrl: q.imageUrl,
    imageAlt: q.imageAlt,
    scenarioText: q.scenarioText,
    scenarioStep: q.scenarioStep,
    sourceQuestionNumber: options.includeAdminDebug ? q.sourceQuestionNumber : void 0,
    aiConfidence: options.includeAdminDebug ? q.aiConfidence : void 0,
    aiNote: options.includeAdminDebug ? q.aiNote : void 0,
    needsReview: options.includeAdminDebug ? q.needsReview : void 0,
    reviewNote: options.includeAdminDebug ? q.reviewNote : void 0,
    verifiedByAdmin: options.includeAdminDebug ? q.verifiedByAdmin : void 0
  };
  switch (q.questionType) {
    case "single_choice":
      return {
        ...base,
        questionType: "single_choice",
        options: q.options
      };
    case "multiple_choice":
      return {
        ...base,
        questionType: "multiple_choice",
        options: q.options
      };
    case "dropdown":
      return {
        ...base,
        questionType: "dropdown",
        slots: q.slots
      };
    case "yes_no_grid":
      return {
        ...base,
        questionType: "yes_no_grid",
        statements: q.statements
      };
    case "drag_and_drop":
      return {
        ...base,
        questionType: "drag_and_drop",
        items: q.items,
        targets: q.targets,
        allowReuse: q.allowReuse
      };
  }
}
var reviewItemStatusSchema = z.enum(["pending", "resolved"]);
var reviewItemSchema = z.object({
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
  questionSnapshot: questionSchema.optional()
});
function isValidatedOrNotReview(question) {
  if (question.needsReview === true) {
    return false;
  }
  return question.verifiedByAdmin === true || !question.needsReview;
}

// ../packages/shared/src/grading.ts
function evaluateQuestionAnswer(q, answer) {
  if (answer === void 0 || answer === null) return false;
  switch (q.questionType) {
    case "single_choice": {
      const correct = q.correctAnswers?.[0];
      if (!correct) return false;
      return String(answer).trim().toLowerCase() === String(correct).trim().toLowerCase();
    }
    case "multiple_choice": {
      if (!Array.isArray(answer) || !Array.isArray(q.correctAnswers)) return false;
      const correctSet = new Set(q.correctAnswers.map((x) => String(x).trim().toLowerCase()));
      const userSet = new Set(answer.map((x) => String(x).trim().toLowerCase()));
      if (correctSet.size !== userSet.size) return false;
      for (const item of correctSet) {
        if (!userSet.has(item)) return false;
      }
      return true;
    }
    case "dropdown": {
      if (typeof answer !== "object" || Array.isArray(answer)) return false;
      const ansMap = answer;
      const correctMap = q.correctAnswers || {};
      const keys = Object.keys(correctMap);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return String(ansMap[key] || "").trim().toLowerCase() === String(correctMap[key] || "").trim().toLowerCase();
      });
    }
    case "yes_no_grid": {
      if (typeof answer !== "object" || Array.isArray(answer)) return false;
      const ansMap = answer;
      const correctMap = q.correctAnswers || {};
      const keys = Object.keys(correctMap);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return String(ansMap[key] || "").trim().toLowerCase() === String(correctMap[key] || "").trim().toLowerCase();
      });
    }
    case "drag_and_drop": {
      if (typeof answer !== "object" || Array.isArray(answer)) return false;
      const ansMap = answer;
      const correctMapping = q.correctMapping || {};
      const keys = Object.keys(correctMapping);
      if (keys.length === 0) return false;
      return keys.every((key) => {
        return String(ansMap[key] || "").trim().toLowerCase() === String(correctMapping[key] || "").trim().toLowerCase();
      });
    }
    default:
      return false;
  }
}
function gradeExamSubmission({
  questions,
  userAnswers,
  certification = "DP-900",
  mode = "official",
  timeSpentSeconds = 0,
  userId
}) {
  let correctCount = 0;
  const topicStats = {};
  questions.forEach((q, idx) => {
    const topicKey = (q.topic || "Conceitos Gerais").toLowerCase();
    if (!topicStats[topicKey]) {
      topicStats[topicKey] = {
        name: q.topic || "Conceitos Gerais",
        total: 0,
        correct: 0
      };
    }
    topicStats[topicKey].total++;
    const isCorrect = evaluateQuestionAnswer(q, userAnswers[idx]);
    if (isCorrect) {
      correctCount++;
      topicStats[topicKey].correct++;
    }
  });
  const totalQuestions = questions.length;
  const scorePercentage = totalQuestions > 0 ? Math.round(correctCount / totalQuestions * 100) : 0;
  const scaledScore = Math.round(scorePercentage * 10);
  const passed = scorePercentage >= 70;
  return {
    userId,
    certification,
    mode,
    totalQuestions,
    correctCount,
    scorePercentage,
    scaledScore,
    passed,
    timeSpentSeconds,
    topicBreakdown: topicStats,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// ../packages/shared/src/feedback-schemas.ts
import { z as z2 } from "zod";
var feedbackCategorySchema = z2.enum([
  "formatting",
  "question_text",
  "image",
  "answer",
  "other"
]);
var questionFeedbackSchema = z2.object({
  id: z2.string().optional(),
  questionId: z2.string().min(1, "ID da quest\xE3o \xE9 obrigat\xF3rio"),
  category: feedbackCategorySchema,
  description: z2.string().max(2e3, "A descri\xE7\xE3o pode ter no m\xE1ximo 2000 caracteres").optional().default(""),
  reportedBy: z2.string().min(1, "UID do usu\xE1rio \xE9 obrigat\xF3rio"),
  reportedByEmail: z2.string().email().optional(),
  createdAt: z2.any(),
  solved: z2.boolean().default(false),
  solvedAt: z2.any().nullable().optional().default(null),
  solvedBy: z2.string().nullable().optional().default(null)
});

// ../packages/shared/src/exam-registry.ts
var EXAMS_REGISTRY = [
  {
    id: "DP-900",
    provider: "MICROSOFT AZURE",
    title: "Azure Data Fundamentals",
    description: "Conceitos de dados relacionais e n\xE3o relacionais, cargas de trabalho anal\xEDticas e pipelines de dados na nuvem Azure.",
    status: "active",
    badge: "DP-900",
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60
    },
    topics: [
      {
        id: "relational data",
        label: "Relational Data on Azure",
        matchPatterns: ["relational data", "relational data on azure", "relational"],
        officialWeight: 0.33
      },
      {
        id: "analytics workloads",
        label: "Analytics Workloads on Azure",
        matchPatterns: ["analytics workloads", "analytics workloads on azure", "analytics"],
        officialWeight: 0.23
      },
      {
        id: "non-relational data",
        label: "Non-Relational Data on Azure",
        matchPatterns: ["non-relational data", "non-relational data on azure", "non-relational"],
        officialWeight: 0.22
      },
      {
        id: "core data concepts",
        label: "Core Data Concepts",
        matchPatterns: ["core data concepts", "core data"],
        officialWeight: 0.22
      }
    ]
  },
  {
    id: "DP-700",
    provider: "MICROSOFT FABRIC",
    title: "Fabric Data Engineer Associate",
    description: "Planejamento, ingest\xE3o, transforma\xE7\xE3o e governan\xE7a de solu\xE7\xF5es de dados anal\xEDticos com o Microsoft Fabric.",
    status: "active",
    badge: "DP-700",
    officialConfig: {
      questionCount: 45,
      timeLimitMinutes: 90
    },
    topics: [
      {
        id: "ingest-and-transform",
        label: "Ingest and transform data",
        matchPatterns: ["ingest and transform data", "ingest and transform"],
        officialWeight: 0.4
      },
      {
        id: "monitor-and-optimize",
        label: "Monitor and optimize data analytics solutions",
        matchPatterns: ["monitor and optimize data analytics solutions", "monitor and optimize"],
        officialWeight: 0.3
      },
      {
        id: "security-and-governance",
        label: "Design and implement data security and governance",
        matchPatterns: [
          "design and implement data security and governance",
          "data security and governance",
          "security and governance"
        ],
        officialWeight: 0.2
      },
      {
        id: "analytics-architecture",
        label: "Design and implement a data analytics architecture",
        matchPatterns: [
          "design and implement a data analytics architecture",
          "data analytics architecture",
          "analytics architecture"
        ],
        officialWeight: 0.1
      }
    ]
  },
  {
    id: "DP-600",
    provider: "MICROSOFT FABRIC",
    title: "Fabric Analytics Engineer Associate",
    description: "Planejamento, prepara\xE7\xE3o, modelagem sem\xE2ntica e an\xE1lise de solu\xE7\xF5es de dados com o Microsoft Fabric.",
    status: "active",
    badge: "DP-600",
    officialConfig: {
      questionCount: 45,
      timeLimitMinutes: 90
    },
    topics: [
      {
        id: "prepare-and-serve",
        label: "Prepare and serve data",
        matchPatterns: ["prepare and serve data", "prepare and serve"],
        officialWeight: 0.45
      },
      {
        id: "semantic-models",
        label: "Implement and manage semantic models",
        matchPatterns: ["implement and manage semantic models", "semantic models"],
        officialWeight: 0.3
      },
      {
        id: "plan-and-implement",
        label: "Plan, implement, and manage a solution for data analytics",
        matchPatterns: [
          "plan, implement, and manage a solution for data analytics",
          "plan, implement, and manage",
          "solution for data analytics"
        ],
        officialWeight: 0.15
      },
      {
        id: "explore-and-analyze",
        label: "Explore and analyze data",
        matchPatterns: ["explore and analyze data", "explore and analyze"],
        officialWeight: 0.1
      }
    ]
  },
  {
    id: "AZ-900",
    provider: "MICROSOFT AZURE",
    title: "Azure Fundamentals",
    description: "Conceitos centrais de nuvem, governan\xE7a e seguran\xE7a na plataforma Microsoft Azure.",
    status: "coming_soon",
    badge: "AZ-900",
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60
    },
    topics: []
  },
  {
    id: "AI-901",
    provider: "MICROSOFT AZURE",
    title: "Azure AI Fundamentals",
    description: "Fundamentos de IA generativa, IA respons\xE1vel e implementa\xE7\xE3o de solu\xE7\xF5es com o Microsoft Foundry.",
    status: "active",
    badge: "AI-901",
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60
    },
    topics: [
      {
        id: "generative-ai-agents",
        label: "Generative AI and AI agents",
        matchPatterns: ["generative ai and ai agents", "generative ai", "ai agents"],
        officialWeight: 0.5
      },
      {
        id: "content-understanding",
        label: "Content understanding and information extraction",
        matchPatterns: [
          "content understanding and information extraction",
          "content understanding",
          "information extraction"
        ],
        officialWeight: 0.2
      },
      {
        id: "responsible-ai",
        label: "Responsible AI",
        matchPatterns: ["responsible ai"],
        officialWeight: 0.15
      },
      {
        id: "speech-conversational-ai",
        label: "Speech and conversational AI",
        matchPatterns: ["speech and conversational ai", "speech", "conversational ai"],
        officialWeight: 0.12
      },
      {
        id: "natural-language-processing",
        label: "Natural language processing",
        matchPatterns: ["natural language processing", "nlp"],
        officialWeight: 0.03
      }
    ]
  }
];
function getExamDefinition(id) {
  if (!id) return void 0;
  const cleanId = id.trim().toUpperCase();
  return EXAMS_REGISTRY.find((e) => e.id.toUpperCase() === cleanId);
}
function matchQuestionTopic(questionTopic, topicDef) {
  if (!questionTopic || !topicDef) return false;
  const normalized = questionTopic.trim().toLowerCase();
  if (topicDef.id.toLowerCase() === normalized) return true;
  if (topicDef.label.toLowerCase() === normalized) return true;
  const isNonRelationalQuestion = normalized.includes("non-relational") || normalized.includes("n\xE3o relacional") || normalized.includes("nao relacional");
  const isNonRelationalTopic = topicDef.id.toLowerCase().includes("non-relational") || topicDef.label.toLowerCase().includes("non-relational");
  if (isNonRelationalQuestion && !isNonRelationalTopic) {
    return false;
  }
  return topicDef.matchPatterns.some((p) => {
    const pattern = p.trim().toLowerCase();
    return normalized === pattern || normalized.includes(pattern) || pattern.includes(normalized);
  });
}

// src/index.ts
import { z as z3 } from "zod";
if (getApps().length === 0) {
  initializeApp();
}
var db = getFirestore();
var auth = getAuth();
var ALLOWED_ORIGINS = [
  "https://zenith-cert.web.app",
  "https://zenith-cert.firebaseapp.com",
  "http://localhost:5173",
  "http://localhost:4173"
];
async function authenticateRequest(req, res) {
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
    res.status(401).json({ error: "N\xE3o autorizado: Token de autentica\xE7\xE3o ausente." });
    return null;
  }
  const idToken = authHeader.split("Bearer ")[1];
  try {
    const decoded = await auth.verifyIdToken(idToken);
    return decoded;
  } catch (err) {
    console.warn("[Auth] Token JWT inv\xE1lido ou expirado:", err.message);
    res.status(401).json({ error: "N\xE3o autorizado: Sess\xE3o inv\xE1lida ou expirada." });
    return null;
  }
}
var getExamSession = onRequest({ cors: false }, async (req, res) => {
  const user = await authenticateRequest(req, res);
  if (!user && req.method === "OPTIONS") return;
  if (!user) return;
  if (req.method !== "POST" && req.method !== "GET") {
    res.status(405).json({ error: "M\xE9todo n\xE3o permitido." });
    return;
  }
  const querySchema = z3.object({
    certification: z3.string().max(50).default("DP-900"),
    mode: z3.enum(["official", "study", "full"]).default("official"),
    count: z3.coerce.number().int().min(1).max(500).optional(),
    topic: z3.string().max(100).optional().nullable(),
    onlyValidated: z3.coerce.boolean().optional(),
    avoidRepeats: z3.coerce.boolean().optional().default(true),
    answeredQuestionIds: z3.array(z3.string()).optional()
  });
  const params = req.method === "POST" ? req.body : req.query;
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    res.status(400).json({ error: "Par\xE2metros inv\xE1lidos.", details: parsed.error.issues });
    return;
  }
  const { certification, mode, topic, onlyValidated, avoidRepeats, answeredQuestionIds } = parsed.data;
  const examDef = getExamDefinition(certification);
  const count = parsed.data.count || (mode === "full" ? 500 : examDef?.officialConfig.questionCount || 40);
  const answeredSet = answeredQuestionIds && answeredQuestionIds.length > 0 ? new Set(answeredQuestionIds) : void 0;
  try {
    const snapshot = await db.collection("questions").where("certification", "==", certification).get();
    const loadedQuestions = [];
    snapshot.forEach((docSnap) => {
      const parseResult = questionSchema.safeParse({ id: docSnap.id, ...docSnap.data() });
      if (parseResult.success) {
        loadedQuestions.push(parseResult.data);
      }
    });
    if (loadedQuestions.length === 0) {
      res.status(404).json({ error: "Nenhuma quest\xE3o encontrada para a certifica\xE7\xE3o informada." });
      return;
    }
    let filtered = [...loadedQuestions];
    if (onlyValidated) {
      filtered = filtered.filter(isValidatedOrNotReview);
    }
    if (topic && topic !== "all") {
      filtered = filtered.filter((q) => (q.topic || "").toLowerCase() === topic.toLowerCase());
    }
    let selected = [];
    if (mode === "full") {
      selected = shuffleArray(filtered);
    } else if (topic && topic !== "all" || !examDef || examDef.topics.length === 0) {
      const prioritized = avoidRepeats && answeredSet ? prioritizeQuestionsByUnseen(filtered, answeredSet) : shuffleArray(filtered);
      selected = prioritized.slice(0, Math.min(count, filtered.length));
    } else {
      const targetTotal = Math.min(count, filtered.length);
      const byTopic = {};
      examDef.topics.forEach((t) => {
        byTopic[t.id] = [];
      });
      filtered.forEach((q) => {
        const matched = examDef.topics.find((t) => matchQuestionTopic(q.topic, t));
        if (matched) {
          byTopic[matched.id].push(q);
        }
      });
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
        const list = avoidRepeats && answeredSet ? prioritizeQuestionsByUnseen(byTopic[a.topicId] || [], answeredSet) : shuffleArray(byTopic[a.topicId] || []);
        selected.push(...list.slice(0, a.floor));
      });
      if (selected.length < targetTotal) {
        const remaining = filtered.filter((q) => !selected.includes(q));
        const prioritizedRemaining = avoidRepeats && answeredSet ? prioritizeQuestionsByUnseen(remaining, answeredSet) : shuffleArray(remaining);
        selected.push(...prioritizedRemaining.slice(0, targetTotal - selected.length));
      }
      if (selected.length > targetTotal) {
        selected = selected.slice(0, targetTotal);
      }
    }
    const shuffledExam = shuffleArray(selected);
    if (mode === "official") {
      const sanitized = shuffledExam.map((q) => sanitizeQuestion(q));
      res.status(200).json({ questions: sanitized, mode, certification, total: sanitized.length });
    } else {
      res.status(200).json({ questions: shuffledExam, mode, certification, total: shuffledExam.length });
    }
  } catch (err) {
    console.error("Erro interno em getExamSession:", err.message);
    res.status(500).json({ error: "Erro interno ao gerar sess\xE3o de exame." });
  }
});
var submitExamSchema = z3.object({
  attemptId: z3.string().max(100).optional(),
  certification: z3.string().max(50).default("DP-900"),
  mode: z3.enum(["official", "study", "full"]).default("official"),
  timeSpentSeconds: z3.number().int().min(0).max(86400).default(0),
  questionIds: z3.array(z3.string().min(1)).min(1).max(150),
  userAnswers: z3.record(z3.string(), z3.any())
});
var submitExamAttempt = onRequest({ cors: false }, async (req, res) => {
  const user = await authenticateRequest(req, res);
  if (!user && req.method === "OPTIONS") return;
  if (!user) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "M\xE9todo n\xE3o permitido." });
    return;
  }
  const parseResult = submitExamSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Payload inv\xE1lido.", details: parseResult.error.issues });
    return;
  }
  const { attemptId, certification, mode, timeSpentSeconds, questionIds, userAnswers } = parseResult.data;
  try {
    const questionDocs = await Promise.all(
      questionIds.map((id) => db.collection("questions").doc(id).get())
    );
    const questions = [];
    for (const snap of questionDocs) {
      if (snap.exists) {
        const parsed = questionSchema.safeParse({ id: snap.id, ...snap.data() });
        if (parsed.success) questions.push(parsed.data);
      }
    }
    if (questions.length === 0) {
      res.status(400).json({ error: "Nenhuma quest\xE3o v\xE1lida encontrada para os IDs fornecidos." });
      return;
    }
    const mappedAnswers = {};
    Object.entries(userAnswers).forEach(([k, v]) => {
      mappedAnswers[Number(k)] = v;
    });
    const attemptResult = gradeExamSubmission({
      questions,
      userAnswers: mappedAnswers,
      certification,
      mode,
      timeSpentSeconds,
      userId: user.uid
    });
    const targetDocRef = attemptId ? db.collection("exam_attempts").doc(attemptId) : db.collection("exam_attempts").doc();
    let originalCreatedAt = FieldValue.serverTimestamp();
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
      updatedAt: FieldValue.serverTimestamp()
    });
    attemptResult.id = targetDocRef.id;
    attemptResult.attemptId = targetDocRef.id;
    attemptResult.questionIds = questionIds;
    attemptResult.userAnswers = mappedAnswers;
    res.status(200).json({
      attempt: attemptResult,
      solvedQuestions: questions
    });
  } catch (err) {
    console.error("Erro interno ao processar submiss\xE3o:", err.message);
    res.status(500).json({ error: "Erro interno ao processar submiss\xE3o do exame." });
  }
});
function prioritizeQuestionsByUnseen(questionsList, answeredSet, shuffle = true) {
  if (!answeredSet || answeredSet.size === 0) {
    return shuffle ? shuffleArray(questionsList) : questionsList;
  }
  const unseen = [];
  const answered = [];
  questionsList.forEach((q) => {
    if (answeredSet.has(q.id || "")) {
      answered.push(q);
    } else {
      unseen.push(q);
    }
  });
  return [
    ...shuffle ? shuffleArray(unseen) : unseen,
    ...shuffle ? shuffleArray(answered) : answered
  ];
}
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export {
  getExamSession,
  submitExamAttempt
};
