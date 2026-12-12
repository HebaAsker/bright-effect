import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/badge';

const inquiryTones = {
  new: 'info',
  in_review: 'warning',
  contacted: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'neutral',
} as const;

export function InquiryStatusBadge({ status }: { status: keyof typeof inquiryTones }) {
  const { t } = useTranslation();
  return <Badge tone={inquiryTones[status]}>{t(`inquiries.status.${status}`)}</Badge>;
}

export function PublishStatusBadge({ status }: { status: 'draft' | 'published' }) {
  const { t } = useTranslation();
  return (
    <Badge tone={status === 'published' ? 'success' : 'neutral'}>
      {t(`common.status.${status}`)}
    </Badge>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  const { t } = useTranslation();
  return (
    <Badge tone={active ? 'success' : 'neutral'}>
      {active ? t('common.active') : t('common.inactive')}
    </Badge>
  );
}
