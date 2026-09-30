import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  type Question,
  type ReviewItem,
  type ReviewItemStatus,
  type UserAnswerValue,
  getQuestionKey,
} from '@zenith-cert/shared';

const LOCAL_REVIEW_ITEMS_KEY_PREFIX = 'zenith_review_items_';

export function getReviewStorageKey(userId?: string | null): string {
  return `${LOCAL_REVIEW_ITEMS_KEY_PREFIX}${userId || 'local'}`;
}

export function stripUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const result: any = {};
  Object.keys(obj).forEach((key) => {
    if (obj[key] !== undefined) {
      if (obj[key] !== null && typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
        result[key] = stripUndefined(obj[key]);
      } else {
        result[key] = obj[key];
      }
    }
  });
  return result;
}

export { getQuestionKey };

/**
 * Reads review items from localStorage
 */
export function getLocalReviewItems(userId?: string | null): ReviewItem[] {
  try {
    const raw = localStorage.getItem(getReviewStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('[reviewService] Failed to read local review items:', e);
    return [];
  }
}

/**
 * Saves review items to localStorage
 */
export function saveLocalReviewItems(items: ReviewItem[], userId?: string | null): void {
  try {
    localStorage.setItem(getReviewStorageKey(userId), JSON.stringify(items));
  } catch (e) {
    console.warn('[reviewService] Failed to save local review items:', e);
  }
}

/**
 * Fetches all review items for a user from Firestore (with local cache fallback)
 */
export async function fetchUserReviewItems(userId?: string | null): Promise<ReviewItem[]> {
  const localItems = getLocalReviewItems(userId);

  if (!db || !userId) {
    return localItems.filter((i) => i.flagged_for_review !== false);
  }

  try {
    const subColRef = collection(db, 'users', userId, 'review_items');
    const snapshot = await getDocs(subColRef);

    if (snapshot.empty) {
      if (localItems.length > 0) {
        // Sync local items to Firestore in background
        localItems.forEach((item) => {
          setDoc(doc(db, 'users', userId, 'review_items', item.questionId), {
            ...item,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        });
      }
      return localItems.filter((i) => i.flagged_for_review !== false);
    }

    const loadedMap = new Map<string, ReviewItem>();

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as ReviewItem;
      const qId = data.questionId || docSnap.id;
      loadedMap.set(qId, {
        ...data,
        id: docSnap.id,
        questionId: qId,
      });
    });

    // Merge with any local offline additions
    localItems.forEach((item) => {
      if (!loadedMap.has(item.questionId)) {
        loadedMap.set(item.questionId, item);
      }
    });

    const merged = Array.from(loadedMap.values()).filter((i) => i.flagged_for_review !== false);

    // Sort by flagged date descending
    merged.sort((a, b) => {
      const timeA = a.flaggedAt ? new Date(a.flaggedAt).getTime() : 0;
      const timeB = b.flaggedAt ? new Date(b.flaggedAt).getTime() : 0;
      return timeB - timeA;
    });

    saveLocalReviewItems(merged, userId);
    return merged;
  } catch (e) {
    console.warn('[reviewService] Failed to fetch Firestore review items, falling back to local:', e);
    return localItems.filter((i) => i.flagged_for_review !== false);
  }
}

/**
 * Saves or updates a single review item
 */
export async function saveReviewItem(userId: string | undefined | null, item: ReviewItem): Promise<void> {
  const current = getLocalReviewItems(userId);
  const existingIdx = current.findIndex((i) => i.questionId === item.questionId);

  let updatedList: ReviewItem[];
  if (existingIdx >= 0) {
    updatedList = [...current];
    updatedList[existingIdx] = { ...updatedList[existingIdx], ...item };
  } else {
    updatedList = [item, ...current];
  }

  saveLocalReviewItems(updatedList, userId);

  if (db && userId) {
    try {
      const docRef = doc(db, 'users', userId, 'review_items', item.questionId);
      await setDoc(docRef, {
        ...stripUndefined(item),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      console.warn('[reviewService] Firestore setDoc failed:', e);
    }
  }
}

/**
 * Batch syncs flagged questions from an active or finished exam
 */
export async function syncFlaggedQuestions(
  userId: string | undefined | null,
  questions: Question[],
  flaggedIndices: Set<number> | number[]
): Promise<ReviewItem[]> {
  const flaggedSet = flaggedIndices instanceof Set ? flaggedIndices : new Set(flaggedIndices);
  if (flaggedSet.size === 0) return getLocalReviewItems(userId);

  const currentItems = getLocalReviewItems(userId);
  const itemMap = new Map<string, ReviewItem>(currentItems.map((i) => [i.questionId, i]));
  const now = new Date().toISOString();

  questions.forEach((q, idx) => {
    if (flaggedSet.has(idx)) {
      const qId = getQuestionKey(q, idx);
      const existing = itemMap.get(qId);

      const reviewItem: ReviewItem = {
        id: qId,
        userId: userId || 'local_user',
        questionId: qId,
        certification: q.certification || 'DP-900',
        topic: q.topic || 'Conceitos Gerais',
        questionText: q.questionText,
        imageUrl: q.imageUrl,
        imageAlt: q.imageAlt,
        questionType: q.questionType,
        flagged_for_review: true,
        status: existing?.status || 'pending',
        flaggedAt: existing?.flaggedAt || now,
        resolvedAt: existing?.resolvedAt || null,
        lastAttemptAt: existing?.lastAttemptAt || null,
        lastAnswer: existing?.lastAnswer || null,
        lastIsCorrect: existing?.lastIsCorrect || null,
        attemptsCount: existing?.attemptsCount || 0,
        sourceQuestionNumber: q.sourceQuestionNumber,
        questionSnapshot: q,
      };

      itemMap.set(qId, reviewItem);

      if (db && userId) {
        setDoc(doc(db, 'users', userId, 'review_items', qId), {
          ...stripUndefined(reviewItem),
          updatedAt: serverTimestamp(),
        }, { merge: true }).catch((err) => {
          console.warn('[reviewService] Failed to sync flagged question to cloud:', err);
        });
      }
    }
  });

  const updated = Array.from(itemMap.values()).filter((i) => i.flagged_for_review !== false);
  updated.sort((a, b) => new Date(b.flaggedAt).getTime() - new Date(a.flaggedAt).getTime());
  saveLocalReviewItems(updated, userId);
  return updated;
}

/**
 * Action: Unflag & Remove item from review repository (Expurgando da fila)
 */
export async function removeReviewItem(userId: string | undefined | null, questionId: string): Promise<void> {
  const current = getLocalReviewItems(userId);
  const updated = current.filter((i) => i.questionId !== questionId);
  saveLocalReviewItems(updated, userId);

  if (db && userId) {
    try {
      await deleteDoc(doc(db, 'users', userId, 'review_items', questionId));
    } catch (e) {
      console.warn('[reviewService] Failed to delete review item from Firestore:', e);
    }
  }
}

/**
 * Action: Transition item status ('pending' <-> 'resolved' / 'mastered')
 */
export async function updateReviewItemStatus(
  userId: string | undefined | null,
  questionId: string,
  status: ReviewItemStatus
): Promise<ReviewItem | null> {
  const current = getLocalReviewItems(userId);
  const idx = current.findIndex((i) => i.questionId === questionId);
  if (idx < 0) return null;

  const now = new Date().toISOString();
  const updatedItem: ReviewItem = {
    ...current[idx],
    status,
    resolvedAt: status === 'resolved' ? now : null,
  };

  current[idx] = updatedItem;
  saveLocalReviewItems(current, userId);

  if (db && userId) {
    try {
      await setDoc(doc(db, 'users', userId, 'review_items', questionId), {
        status,
        resolvedAt: updatedItem.resolvedAt,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      console.warn('[reviewService] Failed to update review status in Firestore:', e);
    }
  }

  return updatedItem;
}

/**
 * Action: Record an isolated retry attempt inside the review module.
 * DOES NOT modify exam_attempts logs or original exam session history!
 */
export async function recordReviewAttempt(
  userId: string | undefined | null,
  questionId: string,
  answer: UserAnswerValue,
  isCorrect: boolean
): Promise<ReviewItem | null> {
  const current = getLocalReviewItems(userId);
  const idx = current.findIndex((i) => i.questionId === questionId);
  if (idx < 0) return null;

  const now = new Date().toISOString();
  const prevAttempts = current[idx].attemptsCount || 0;

  const updatedItem: ReviewItem = {
    ...current[idx],
    lastAttemptAt: now,
    lastAnswer: answer,
    lastIsCorrect: isCorrect,
    attemptsCount: prevAttempts + 1,
  };

  current[idx] = updatedItem;
  saveLocalReviewItems(current, userId);

  if (db && userId) {
    try {
      await setDoc(doc(db, 'users', userId, 'review_items', questionId), {
        lastAttemptAt: now,
        lastAnswer: answer,
        lastIsCorrect: isCorrect,
        attemptsCount: updatedItem.attemptsCount,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      console.warn('[reviewService] Failed to record isolated attempt in Firestore:', e);
    }
  }

  return updatedItem;
}

/**
 * Computes summary stats for review items
 */
export function calculateReviewStats(items: ReviewItem[]): {
  total: number;
  pending: number;
  resolved: number;
  masteryRate: number;
} {
  const total = items.length;
  const pending = items.filter((i) => i.status === 'pending').length;
  const resolved = items.filter((i) => i.status === 'resolved').length;
  const masteryRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return { total, pending, resolved, masteryRate };
}
