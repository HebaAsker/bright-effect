import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { request } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';
import type { HealthStatus } from '../../types/api';

export function HomePage() {
  const { t } = useTranslation();

  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => request<HealthStatus>(endpoints.health(), { signal }),
    retry: 1,
    staleTime: 30_000,
  });

  const statusKey = health.isError
    ? 'health.error'
    : health.data?.status === 'ok'
      ? 'health.ok'
      : 'health.degraded';

  return (
    <div className="page">
      <h1>{t('home.title')}</h1>
      <p className="muted">{t('home.subtitle')}</p>

      <p className="status-line">
        <span className="status-dot" />
        {t('home.apiStatus')}: {health.isPending ? t('common.loading') : t(statusKey)}
      </p>

      <div className="placeholder">
        <h2>{t('common.placeholderTitle')}</h2>
        <p className="muted">{t('common.placeholderBody')}</p>
      </div>
    </div>
  );
}
