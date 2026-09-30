import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useQuestions } from '../hooks/useQuestions';
import * as api from '../lib/api';

vi.mock('../lib/firebase', () => ({
  auth: {
    currentUser: null,
  },
  db: {},
}));

vi.mock('../lib/api', () => ({
  getExamSessionApi: vi.fn(),
}));

describe('useQuestions Hook', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
    vi.clearAllMocks();
  });

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };

  it('does not run query when enabled is false (unauthenticated)', async () => {
    const { result } = renderHook(
      () => useQuestions('DP-900', { userId: null, enabled: false }),
      { wrapper: createWrapper() }
    );

    expect(result.current.isPending).toBe(true);
    expect(result.current.fetchStatus).toBe('idle');
    expect(api.getExamSessionApi).not.toHaveBeenCalled();
  });

  it('fetches questions via Cloud Function when user is authenticated', async () => {
    const mockQuestions = [
      {
        id: 'q-1',
        questionType: 'single_choice',
        certification: 'DP-900',
        topic: 'relational data',
        questionText: 'Azure SQL Database é PaaS?',
        options: [
          { id: 'a', text: 'Sim' },
          { id: 'b', text: 'Não' },
        ],
        correctAnswers: ['a'],
      },
    ];

    const { auth } = await import('../lib/firebase');
    (auth as any).currentUser = { uid: 'user-456' };

    vi.mocked(api.getExamSessionApi).mockResolvedValueOnce({
      questions: mockQuestions as any,
      mode: 'study',
      certification: 'DP-900',
      total: 1,
    });

    const { result } = renderHook(
      () => useQuestions('DP-900', { userId: 'user-456', enabled: true }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.getExamSessionApi).toHaveBeenCalledWith({
      certification: 'DP-900',
      mode: 'study',
      count: 500,
    });
    expect(result.current.data).toEqual(mockQuestions);
  });
});
