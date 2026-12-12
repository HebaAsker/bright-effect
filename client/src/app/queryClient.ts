import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/httpClient';

/**
 * Caching follows the plan in docs/ARCHITECTURE.md: lists stay fresh for a
 * minute, details for five, and settings and page content for ten. A 4xx is a
 * decision, not a blip, so it is never retried; a network or 5xx failure is
 * retried once.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
