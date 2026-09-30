import {
  type ExamDefinition,
  type ExamConfig,
  getExamDefinition,
} from '@zenith-cert/shared';

export type AppRoute = 'hub' | 'exam-detail' | 'analytics' | 'review';

export interface RouteResolution {
  route: AppRoute;
  examId?: string;
}

/**
 * Normalizes a URL path by stripping query string and hash,
 * removing redundant slashes, and trimming whitespace.
 */
function cleanPath(rawPath?: string | null): string {
  if (!rawPath || typeof rawPath !== 'string') return '';
  const withoutQueryOrHash = rawPath.split(/[?#]/)[0].trim();
  return withoutQueryOrHash.replace(/\/+/g, '/');
}

/**
 * Extracts and validates an exam slug from a path.
 * Supports /simulados/:examId (case-insensitive, ignoring query params and trailing slashes).
 * Returns canonical uppercase exam ID (e.g., 'DP-700') if recognized in registry, else null.
 */
export function parseExamSlug(rawPath?: string | null): string | null {
  const cleaned = cleanPath(rawPath);
  if (!cleaned) return null;

  // Split path into segments without leading/trailing empty parts
  const segments = cleaned.replace(/^\/+|\/+$/g, '').split('/');
  if (segments.length < 2) return null;

  const [prefix, rawSlug] = segments;
  if (prefix.toLowerCase() !== 'simulados' || !rawSlug) {
    return null;
  }

  // Look up in exam registry
  const exam = getExamDefinition(rawSlug);
  return exam ? exam.id : null;
}

/**
 * Formats an exam ID into a URL-safe lowercase slug (e.g. 'DP-700' -> 'dp-700').
 */
export function formatExamSlug(examId?: string | null): string {
  if (!examId || typeof examId !== 'string') return '';
  return examId.trim().toLowerCase();
}

/**
 * Builds the canonical SPA URL for an exam (e.g. '/simulados/dp-700').
 */
export function buildExamUrl(examId?: string | null): string {
  const slug = formatExamSlug(examId);
  return slug ? `/simulados/${slug}` : '/simulados';
}

/**
 * Creates an ExamConfig for official, study, or custom execution modes.
 */
export function createExamConfig(
  exam: ExamDefinition,
  mode: 'official' | 'study' | 'custom',
  options?: {
    timeLimitMinutes?: number;
    count?: number;
    topic?: string | null;
    onlyValidated?: boolean;
  }
): ExamConfig {
  const count =
    options?.count !== undefined && options.count !== null
      ? options.count
      : exam.officialConfig.questionCount;

  const topic =
    options?.topic !== undefined
      ? options.topic === 'all'
        ? null
        : options.topic
      : undefined;

  const onlyValidatedProp = options?.onlyValidated ? { onlyValidated: true } : {};

  if (mode === 'official') {
    return {
      mode: 'official',
      timeLimitMinutes:
        options?.timeLimitMinutes !== undefined
          ? options.timeLimitMinutes
          : exam.officialConfig.timeLimitMinutes,
      certification: exam.id,
      count,
      ...(topic !== undefined ? { topic } : {}),
      ...onlyValidatedProp,
    };
  }

  if (mode === 'study') {
    return {
      mode: 'study',
      timeLimitMinutes: options?.timeLimitMinutes !== undefined ? options.timeLimitMinutes : 0,
      certification: exam.id,
      count,
      ...(topic !== undefined ? { topic } : {}),
      ...onlyValidatedProp,
    };
  }

  // mode === 'custom'
  const timeLimit = options?.timeLimitMinutes ?? 0;
  return {
    mode: timeLimit > 0 ? 'official' : 'study',
    timeLimitMinutes: timeLimit,
    certification: exam.id,
    count,
    ...(topic !== undefined ? { topic } : {}),
    ...onlyValidatedProp,
  };
}

/**
 * Resolves a URL pathname to an application route and optional examId.
 */
export function resolveRoute(pathname?: string | null): RouteResolution {
  const cleaned = cleanPath(pathname);
  if (!cleaned || cleaned === '/') {
    return { route: 'hub' };
  }

  const segments = cleaned.replace(/^\/+|\/+$/g, '').split('/');
  const first = segments[0]?.toLowerCase();

  if (first === 'simulados') {
    if (segments.length === 1) {
      return { route: 'hub' };
    }
    const slug = segments[1];
    const exam = getExamDefinition(slug);
    if (exam) {
      return { route: 'exam-detail', examId: exam.id };
    }
    // Unknown exam under /simulados/ falls back gracefully to hub
    return { route: 'hub' };
  }

  if (first === 'telemetria') {
    return { route: 'analytics' };
  }

  if (first === 'revisao') {
    return { route: 'review' };
  }

  return { route: 'hub' };
}
