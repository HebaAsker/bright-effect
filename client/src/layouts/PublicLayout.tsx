import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDirection } from '../hooks/useDirection';
import { supportedLanguages } from '../i18n';

const links = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/about', key: 'nav.about', end: false },
  { to: '/services', key: 'nav.services', end: false },
  { to: '/portfolio', key: 'nav.portfolio', end: false },
  { to: '/contact', key: 'nav.contact', end: false },
] as const;

export function PublicLayout() {
  const { t, i18n } = useTranslation();
  useDirection();

  const nextLanguage = supportedLanguages.find((language) => language !== i18n.language) ?? 'en';

  return (
    <>
      <header className="site-header">
        <div className="inner">
          <span className="brand">{t('app.name')}</span>
          <nav className="nav-links">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {t(link.key)}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            className="language-button"
            onClick={() => void i18n.changeLanguage(nextLanguage)}
          >
            {t('common.language')}
          </button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="inner">
          {t('app.name')} · {new Date().getFullYear()}
        </div>
      </footer>
    </>
  );
}
