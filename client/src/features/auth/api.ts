import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, setSessionCsrfToken } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}

export interface Session {
  user: AdminUser;
  csrfToken: string;
}

export const authKeys = {
  me: ['auth', 'me'] as const,
};

/**
 * Boot call. A 401 is the normal "not signed in" answer, so it is not retried
 * and it must not trigger the refresh retry used by other endpoints.
 */
export function useSessionQuery() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: async ({ signal }) => {
      const session = await request<Session>(endpoints.auth.me(), {
        signal,
        retryOnUnauthorized: false,
      });
      setSessionCsrfToken(session.csrfToken);
      return session;
    },
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnMount: false,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      request<Session>(endpoints.auth.login(), { method: 'POST', body, retryOnUnauthorized: false }),
    onSuccess: (session) => {
      setSessionCsrfToken(session.csrfToken);
      queryClient.setQueryData(authKeys.me, session);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      request<void>(endpoints.auth.logout(), { method: 'POST', retryOnUnauthorized: false }),
    onSettled: () => {
      setSessionCsrfToken(null);
      queryClient.removeQueries();
    },
  });
}
