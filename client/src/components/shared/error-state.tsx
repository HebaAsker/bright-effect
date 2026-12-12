import { useTranslation } from 'react-i18next';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { messageFor } from '../../lib/errors';

export function ErrorState({
  error,
  onRetry,
  title,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const { t } = useTranslation();

  return (
    <div className="p-4">
      <Alert tone="error" title={title ?? t('errors.loadFailed')}>
        <p>{messageFor(error, t)}</p>
        {onRetry ? (
          <Button size="sm" variant="outline" className="mt-2" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : null}
      </Alert>
    </div>
  );
}
