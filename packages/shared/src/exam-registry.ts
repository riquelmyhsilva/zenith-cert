export interface ExamTopicDefinition {
  id: string;
  label: string;
  matchPatterns: string[];
  officialWeight: number; // e.g., 0.33 for 33%
}

export interface ExamDefinition {
  id: string;
  provider: string;
  title: string;
  description: string;
  status: 'active' | 'coming_soon';
  badge: string;
  officialConfig: {
    questionCount: number;
    timeLimitMinutes: number;
  };
  topics: ExamTopicDefinition[];
}

export interface ExamTopicCounts {
  total: number;
  byTopic: Record<string, number>; // key: topic.id -> count
}

export const EXAMS_REGISTRY: ExamDefinition[] = [
  {
    id: 'DP-900',
    provider: 'MICROSOFT AZURE',
    title: 'Azure Data Fundamentals',
    description: 'Conceitos de dados relacionais e não relacionais, cargas de trabalho analíticas e pipelines de dados na nuvem Azure.',
    status: 'active',
    badge: 'DP-900',
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60,
    },
    topics: [
      {
        id: 'relational data',
        label: 'Relational Data on Azure',
        matchPatterns: ['relational data', 'relational data on azure', 'relational'],
        officialWeight: 0.33,
      },
      {
        id: 'analytics workloads',
        label: 'Analytics Workloads on Azure',
        matchPatterns: ['analytics workloads', 'analytics workloads on azure', 'analytics'],
        officialWeight: 0.23,
      },
      {
        id: 'non-relational data',
        label: 'Non-Relational Data on Azure',
        matchPatterns: ['non-relational data', 'non-relational data on azure', 'non-relational'],
        officialWeight: 0.22,
      },
      {
        id: 'core data concepts',
        label: 'Core Data Concepts',
        matchPatterns: ['core data concepts', 'core data'],
        officialWeight: 0.22,
      },
    ],
  },
  {
    id: 'DP-700',
    provider: 'MICROSOFT FABRIC',
    title: 'Fabric Data Engineer Associate',
    description: 'Planejamento, ingestão, transformação e governança de soluções de dados analíticos com o Microsoft Fabric.',
    status: 'active',
    badge: 'DP-700',
    officialConfig: {
      questionCount: 45,
      timeLimitMinutes: 90,
    },
    topics: [
      {
        id: 'ingest-and-transform',
        label: 'Ingest and transform data',
        matchPatterns: ['ingest and transform data', 'ingest and transform'],
        officialWeight: 0.40,
      },
      {
        id: 'monitor-and-optimize',
        label: 'Monitor and optimize data analytics solutions',
        matchPatterns: ['monitor and optimize data analytics solutions', 'monitor and optimize'],
        officialWeight: 0.30,
      },
      {
        id: 'security-and-governance',
        label: 'Design and implement data security and governance',
        matchPatterns: [
          'design and implement data security and governance',
          'data security and governance',
          'security and governance',
        ],
        officialWeight: 0.20,
      },
      {
        id: 'analytics-architecture',
        label: 'Design and implement a data analytics architecture',
        matchPatterns: [
          'design and implement a data analytics architecture',
          'data analytics architecture',
          'analytics architecture',
        ],
        officialWeight: 0.10,
      },
    ],
  },
  {
    id: 'DP-600',
    provider: 'MICROSOFT FABRIC',
    title: 'Fabric Analytics Engineer Associate',
    description: 'Planejamento, preparação, modelagem semântica e análise de soluções de dados com o Microsoft Fabric.',
    status: 'active',
    badge: 'DP-600',
    officialConfig: {
      questionCount: 45,
      timeLimitMinutes: 90,
    },
    topics: [
      {
        id: 'prepare-and-serve',
        label: 'Prepare and serve data',
        matchPatterns: ['prepare and serve data', 'prepare and serve'],
        officialWeight: 0.45,
      },
      {
        id: 'semantic-models',
        label: 'Implement and manage semantic models',
        matchPatterns: ['implement and manage semantic models', 'semantic models'],
        officialWeight: 0.30,
      },
      {
        id: 'plan-and-implement',
        label: 'Plan, implement, and manage a solution for data analytics',
        matchPatterns: [
          'plan, implement, and manage a solution for data analytics',
          'plan, implement, and manage',
          'solution for data analytics',
        ],
        officialWeight: 0.15,
      },
      {
        id: 'explore-and-analyze',
        label: 'Explore and analyze data',
        matchPatterns: ['explore and analyze data', 'explore and analyze'],
        officialWeight: 0.10,
      },
    ],
  },
  {
    id: 'AZ-900',
    provider: 'MICROSOFT AZURE',
    title: 'Azure Fundamentals',
    description: 'Conceitos centrais de nuvem, governança e segurança na plataforma Microsoft Azure.',
    status: 'coming_soon',
    badge: 'AZ-900',
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60,
    },
    topics: [],
  },
  {
    id: 'AI-901',
    provider: 'MICROSOFT AZURE',
    title: 'Azure AI Fundamentals',
    description: 'Fundamentos de IA generativa, IA responsável e implementação de soluções com o Microsoft Foundry.',
    status: 'active',
    badge: 'AI-901',
    officialConfig: {
      questionCount: 40,
      timeLimitMinutes: 60,
    },
    topics: [
      {
        id: 'generative-ai-agents',
        label: 'Generative AI and AI agents',
        matchPatterns: ['generative ai and ai agents', 'generative ai', 'ai agents'],
        officialWeight: 0.50,
      },
      {
        id: 'content-understanding',
        label: 'Content understanding and information extraction',
        matchPatterns: [
          'content understanding and information extraction',
          'content understanding',
          'information extraction',
        ],
        officialWeight: 0.20,
      },
      {
        id: 'responsible-ai',
        label: 'Responsible AI',
        matchPatterns: ['responsible ai'],
        officialWeight: 0.15,
      },
      {
        id: 'speech-conversational-ai',
        label: 'Speech and conversational AI',
        matchPatterns: ['speech and conversational ai', 'speech', 'conversational ai'],
        officialWeight: 0.12,
      },
      {
        id: 'natural-language-processing',
        label: 'Natural language processing',
        matchPatterns: ['natural language processing', 'nlp'],
        officialWeight: 0.03,
      },
    ],
  },
];

/**
 * Retrieves an exam definition by ID (case-insensitive)
 */
export function getExamDefinition(id?: string | null): ExamDefinition | undefined {
  if (!id) return undefined;
  const cleanId = id.trim().toUpperCase();
  return EXAMS_REGISTRY.find((e) => e.id.toUpperCase() === cleanId);
}

/**
 * Retrieves an exam definition by slug (case-insensitive)
 */
export function getExamDefinitionBySlug(slug?: string | null): ExamDefinition | undefined {
  if (!slug) return undefined;
  const cleanSlug = slug.trim().toLowerCase();
  return EXAMS_REGISTRY.find((e) => e.id.toLowerCase() === cleanSlug);
}

/**
 * Returns all active exams
 */
export function getActiveExams(): ExamDefinition[] {
  return EXAMS_REGISTRY.filter((e) => e.status === 'active');
}

/**
 * Checks if a question's topic matches a topic definition
 */
export function matchQuestionTopic(questionTopic?: string | null, topicDef?: ExamTopicDefinition | null): boolean {
  if (!questionTopic || !topicDef) return false;
  const normalized = questionTopic.trim().toLowerCase();
  if (topicDef.id.toLowerCase() === normalized) return true;
  if (topicDef.label.toLowerCase() === normalized) return true;

  // Disambiguation: avoid false positive where "non-relational" matches "relational"
  const isNonRelationalQuestion =
    normalized.includes('non-relational') ||
    normalized.includes('não relacional') ||
    normalized.includes('nao relacional');
  const isNonRelationalTopic =
    topicDef.id.toLowerCase().includes('non-relational') ||
    topicDef.label.toLowerCase().includes('non-relational');
  if (isNonRelationalQuestion && !isNonRelationalTopic) {
    return false;
  }

  return topicDef.matchPatterns.some((p) => {
    const pattern = p.trim().toLowerCase();
    return normalized === pattern || normalized.includes(pattern) || pattern.includes(normalized);
  });
}

/**
 * Computes dynamic question counts for an exam and each of its topics
 */
export function computeExamTopicCounts(
  questions: Array<{ topic?: string; certification?: string }>,
  exam: ExamDefinition
): ExamTopicCounts {
  const filtered = questions.filter(
    (q) => (q.certification || '').trim().toUpperCase() === exam.id.toUpperCase()
  );

  const byTopic: Record<string, number> = {};
  exam.topics.forEach((t) => {
    byTopic[t.id] = 0;
  });

  filtered.forEach((q) => {
    const matchedTopic = exam.topics.find((t) => matchQuestionTopic(q.topic, t));
    if (matchedTopic) {
      byTopic[matchedTopic.id] = (byTopic[matchedTopic.id] || 0) + 1;
    }
  });

  return {
    total: filtered.length,
    byTopic,
  };
}
