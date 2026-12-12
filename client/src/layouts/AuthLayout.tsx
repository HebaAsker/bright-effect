import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDirection } from '../hooks/useDirection';
import { LanguageSwitcher } from '../components/shared/language-switcher';

/** Centered shell for the sign-in screen. */
export function AuthLayout() {
  const { t } = useTranslation();
  useDirection();

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-sm font-semibold text-slate-700">{t('app.name')}</span>
        <LanguageSwitcher />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
