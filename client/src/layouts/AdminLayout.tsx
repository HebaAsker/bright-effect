import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ExternalLink,
  FileText,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Tags,
  X,
} from 'lucide-react';
import { useDirection } from '../hooks/useDirection';
import { useAuth } from '../features/auth/use-auth';
import { LanguageSwitcher } from '../components/shared/language-switcher';
import { cn } from '../lib/cn';

const navigation = [
  { to: '/admin', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', labelKey: 'nav.projects', icon: FolderKanban, end: false },
  { to: '/admin/services', labelKey: 'nav.services', icon: Sparkles, end: false },
  { to: '/admin/categories', labelKey: 'nav.categories', icon: Tags, end: false },
  { to: '/admin/content/home', labelKey: 'nav.content', icon: FileText, end: false },
  { to: '/admin/media', labelKey: 'nav.media', icon: Images, end: false },
  { to: '/admin/inquiries', labelKey: 'nav.inquiries', icon: Inbox, end: false },
  { to: '/admin/settings', labelKey: 'nav.settings', icon: Settings, end: false },
] as const;

/**
 * Dashboard shell: a sidebar of the content modules and a topbar with the
 * signed-in administrator. No brand colour or typeface is chosen here; the
 * public design arrives in Phase 6 and only the public site uses it.
 */
export function AdminLayout() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const { direction } = useDirection();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <NavLink to="/admin" className="text-sm font-semibold text-slate-900">
          {t('app.name')}
          <span className="ms-2 text-xs font-normal text-slate-500">{t('admin.title')}</span>
        </NavLink>
        <button
          type="button"
          className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label={t('common.close')}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                )
              }
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{t(item.labelKey)}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <a
          href="/"
          className="mb-2 flex items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-600 hover:bg-slate-100"
        >
          <ExternalLink aria-hidden className="size-3.5" />
          {t('admin.viewSite')}
        </a>
        <div className="px-3 py-1">
          <p className="truncate text-xs font-medium text-slate-800">{user?.name}</p>
          <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-600 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut aria-hidden className="size-3.5 rtl:rotate-180" />
          {t('admin.signOut')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir={direction}>
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 border-e border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t('common.close')}
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 start-0 w-64 border-e border-slate-200 bg-white">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:ps-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur">
          <button
            type="button"
            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label={t('common.openMenu')}
          >
            <Menu aria-hidden className="size-5" />
          </button>

          <p className="hidden text-xs text-slate-500 sm:block">{t('admin.workspaceHint')}</p>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
          </div>
        </header>

        <main key={location.pathname} className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
