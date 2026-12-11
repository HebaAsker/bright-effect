import { useTranslation } from 'react-i18next';

export function PortfolioPage() {
  const { t } = useTranslation();

  return (
    <div className="page">
      <h1>{t('nav.portfolio')}</h1>
      <div className="placeholder">
        <h2>{t('common.placeholderTitle')}</h2>
        <p className="muted">{t('common.placeholderBody')}</p>
      </div>
    </div>
  );
}
