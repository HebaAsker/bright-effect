import { useTranslation } from 'react-i18next';

export function AdminLoginPage() {
  const { t } = useTranslation();

  return (
    <div className="page">
      <h1>{t('admin.login')}</h1>
      <div className="placeholder">
        <p className="muted">{t('admin.notice')}</p>
      </div>
    </div>
  );
}
