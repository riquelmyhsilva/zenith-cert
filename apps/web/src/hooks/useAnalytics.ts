import { useState, useEffect, useCallback, useMemo } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  calculateAnalytics,
  type AnalyticsReport,
  type ExamAttempt,
} from '@zenith-cert/shared';

export interface UseAnalyticsResult {
  report: AnalyticsReport;
  rawAttempts: ExamAttempt[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  certificationFilter?: string | null;
  setCertificationFilter?: (cert: string | null) => void;
  availableCertifications?: string[];
}

export function useAnalytics(
  userId?: string | null,
  initialCertification?: string | null
): UseAnalyticsResult {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawAttempts, setRawAttempts] = useState<ExamAttempt[]>([]);
  const [certificationFilter, setCertificationFilter] = useState<string | null>(
    initialCertification || null
  );

  useEffect(() => {
    setCertificationFilter(initialCertification || null);
  }, [initialCertification]);

  const fetchAttempts = useCallback(async () => {
    if (!userId) {
      setRawAttempts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (!db) {
        throw new Error('Firestore database instance not initialized');
      }

      const attemptsRef = collection(db, 'exam_attempts');
      // Query attempts for this user
      const q = query(
        attemptsRef,
        where('userId', '==', userId)
      );

      const snapshot = await getDocs(q);
      const loaded: ExamAttempt[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        let createdAtStr: string | undefined;

        if (data.createdAt && typeof data.createdAt.toDate === 'function') {
          createdAtStr = data.createdAt.toDate().toISOString();
        } else if (typeof data.createdAt === 'string') {
          createdAtStr = data.createdAt;
        } else if (typeof data.createdAt === 'number') {
          createdAtStr = new Date(data.createdAt).toISOString();
        }

        loaded.push({
          id: docSnap.id,
          userId: data.userId || userId,
          certification: data.certification || 'DP-900',
          mode: data.mode || 'official',
          totalQuestions: Number(data.totalQuestions || 0),
          correctCount: Number(data.correctCount || 0),
          scorePercentage: Number(data.scorePercentage || 0),
          scaledScore: Number(data.scaledScore || 0),
          passed: Boolean(data.passed),
          timeSpentSeconds: Number(data.timeSpentSeconds || 0),
          topicBreakdown: data.topicBreakdown || {},
          createdAt: createdAtStr,
        });
      });

      // Sort loaded attempts chronologically descending (newest first)
      loaded.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });

      setRawAttempts(loaded);
    } catch (err: any) {
      console.warn('[useAnalytics] Error fetching attempts:', err);
      setError(err?.message || 'Falha ao carregar métricas de desempenho.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAttempts();
  }, [fetchAttempts]);

  const availableCertifications = useMemo(() => {
    const certSet = new Set<string>();
    rawAttempts.forEach((a) => {
      if (a.certification) certSet.add(a.certification.trim().toUpperCase());
    });
    return Array.from(certSet).sort();
  }, [rawAttempts]);

  const report = useMemo(() => {
    const attempts =
      certificationFilter && certificationFilter !== 'ALL'
        ? rawAttempts.filter(
            (a) =>
              (a.certification || '').trim().toUpperCase() ===
              certificationFilter.trim().toUpperCase()
          )
        : rawAttempts;
    return calculateAnalytics(attempts);
  }, [rawAttempts, certificationFilter]);

  return {
    report,
    rawAttempts,
    loading,
    error,
    refetch: fetchAttempts,
    certificationFilter,
    setCertificationFilter,
    availableCertifications,
  };
}
