import { useTranslation } from 'react-i18next';

export function AdminDashboardPage() {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('admin.dashboard')}</h1>
      <div className="placeholder">
        <p className="muted">{t('admin.notice')}</p>
      </div>
    </div>
  );
}
