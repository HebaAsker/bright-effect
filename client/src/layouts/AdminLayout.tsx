import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDirection } from '../hooks/useDirection';

/**
 * Shell for the dashboard. Authentication and the sidebar sections are added in
 * phases 4 and 5; this file only holds the frame so routes exist from day one.
 */
export function AdminLayout() {
  const { t } = useTranslation();
  useDirection();

  return (
    <>
      <header className="site-header">
        <div className="inner">
          <span className="brand">
            {t('app.name')} · {t('admin.dashboard')}
          </span>
          <nav className="nav-links">
            <NavLink to="/admin">{t('admin.dashboard')}</NavLink>
            <NavLink to="/">{t('nav.home')}</NavLink>
          </nav>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
