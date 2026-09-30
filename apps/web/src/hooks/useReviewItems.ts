import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ReviewItem, ReviewItemStatus, UserAnswerValue } from '@zenith-cert/shared';
import {
  fetchUserReviewItems,
  removeReviewItem,
  updateReviewItemStatus,
  recordReviewAttempt,
  calculateReviewStats,
} from '../lib/reviewService';

export interface UseReviewItemsReturn {
  items: ReviewItem[];
  filteredItems: ReviewItem[];
  paginatedItems: ReviewItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;

  // Pagination
  currentPage: number;
  totalPages: number;
  pageSize: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;

  // Filters
  statusFilter: 'all' | 'pending' | 'resolved';
  setStatusFilter: (status: 'all' | 'pending' | 'resolved') => void;
  topicFilter: string;
  setTopicFilter: (topic: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Metadata & Stats
  availableTopics: string[];
  stats: {
    total: number;
    pending: number;
    resolved: number;
    masteryRate: number;
  };

  // Actions / Mutations
  unflagItem: (questionId: string) => Promise<void>;
  toggleStatus: (questionId: string, newStatus: ReviewItemStatus) => Promise<void>;
  submitAnswer: (questionId: string, answer: UserAnswerValue, isCorrect: boolean) => Promise<void>;
}

export function useReviewItems(userId?: string | null): UseReviewItemsReturn {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(5);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUserReviewItems(userId);
      setItems(data);
    } catch (err: any) {
      console.warn('[useReviewItems] Error fetching review items:', err);
      setError(err?.message || 'Falha ao carregar o repositório de questões marcadas.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Derived available topics from current items
  const availableTopics = useMemo(() => {
    const topicSet = new Set<string>();
    items.forEach((item) => {
      if (item.topic) {
        topicSet.add(item.topic);
      }
    });
    return Array.from(topicSet).sort();
  }, [items]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Status Filter
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      // 2. Topic Filter
      if (topicFilter !== 'all' && (item.topic || '').toLowerCase() !== topicFilter.toLowerCase()) {
        return false;
      }
      // 3. Search Query
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        const textMatch = (item.questionText || '').toLowerCase().includes(q);
        const topicMatch = (item.topic || '').toLowerCase().includes(q);
        if (!textMatch && !topicMatch) return false;
      }
      return true;
    });
  }, [items, statusFilter, topicFilter, searchQuery]);

  // Reset page when filter changes if out of bounds
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // Paginated Slice
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  // Summary stats
  const stats = useMemo(() => {
    return calculateReviewStats(items);
  }, [items]);

  // Action: Unflag & remove from queue
  const unflagItem = useCallback(
    async (questionId: string) => {
      // Optimistic update
      setItems((prev) => prev.filter((i) => i.questionId !== questionId));
      try {
        await removeReviewItem(userId, questionId);
      } catch (err) {
        console.warn('[useReviewItems] unflagItem failed, refetching:', err);
        loadItems();
      }
    },
    [userId, loadItems]
  );

  // Action: Toggle status (pending <-> resolved)
  const toggleStatus = useCallback(
    async (questionId: string, newStatus: ReviewItemStatus) => {
      // Optimistic update
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((i) => {
          if (i.questionId === questionId) {
            return {
              ...i,
              status: newStatus,
              resolvedAt: newStatus === 'resolved' ? now : null,
            };
          }
          return i;
        })
      );
      try {
        await updateReviewItemStatus(userId, questionId, newStatus);
      } catch (err) {
        console.warn('[useReviewItems] toggleStatus failed, refetching:', err);
        loadItems();
      }
    },
    [userId, loadItems]
  );

  // Action: Isolated attempt submission
  const submitAnswer = useCallback(
    async (questionId: string, answer: UserAnswerValue, isCorrect: boolean) => {
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((i) => {
          if (i.questionId === questionId) {
            return {
              ...i,
              lastAttemptAt: now,
              lastAnswer: answer,
              lastIsCorrect: isCorrect,
              attemptsCount: (i.attemptsCount || 0) + 1,
            };
          }
          return i;
        })
      );
      try {
        await recordReviewAttempt(userId, questionId, answer, isCorrect);
      } catch (err) {
        console.warn('[useReviewItems] submitAnswer recording failed:', err);
      }
    },
    [userId]
  );

  const handleSetPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [totalPages]);

  const handleSetPageSize = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  return {
    items,
    filteredItems,
    paginatedItems,
    loading,
    error,
    refetch: loadItems,
    currentPage,
    totalPages,
    pageSize,
    setPage: handleSetPage,
    setPageSize: handleSetPageSize,
    statusFilter,
    setStatusFilter,
    topicFilter,
    setTopicFilter,
    searchQuery,
    setSearchQuery,
    availableTopics,
    stats,
    unflagItem,
    toggleStatus,
    submitAnswer,
  };
}
