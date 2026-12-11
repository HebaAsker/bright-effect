import { useTranslation } from 'react-i18next';

export function ContactPage() {
  const { t } = useTranslation();

  return (
    <div className="page">
      <h1>{t('nav.contact')}</h1>
      <div className="placeholder">
        <h2>{t('common.placeholderTitle')}</h2>
        <p className="muted">{t('common.placeholderBody')}</p>
      </div>
    </div>
  );
}
