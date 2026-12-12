import { useNavigate } from 'react-router-dom';
import { useSessionQuery, useLoginMutation, useLogoutMutation, type AdminUser } from './api';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthValue {
  status: AuthStatus;
  user: AdminUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  isSigningIn: boolean;
}

/** The one place the dashboard asks who is signed in. */
export function useAuth(): AuthValue {
  const session = useSessionQuery();
  const login = useLoginMutation();
  const logout = useLogoutMutation();
  const navigate = useNavigate();

  const status: AuthStatus = session.isPending
    ? 'loading'
    : session.data
      ? 'authenticated'
      : 'anonymous';

  return {
    status,
    user: session.data?.user ?? null,
    isSigningIn: login.isPending,
    signIn: async (email, password) => {
      await login.mutateAsync({ email, password });
    },
    signOut: async () => {
      await logout.mutateAsync().catch(() => undefined);
      navigate('/admin/login', { replace: true });
    },
  };
}
