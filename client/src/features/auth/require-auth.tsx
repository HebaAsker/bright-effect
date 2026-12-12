import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from './use-auth';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-400">
      <Loader2 aria-hidden className="size-6 animate-spin" />
    </div>
  );
}

/**
 * Guards every dashboard route. An anonymous visitor is sent to the sign-in
 * screen and returned to the page they asked for once the session exists.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageLoader />;

  if (status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <>{children}</>;
}
