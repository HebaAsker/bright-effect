import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  FolderKanban,
  Images,
  Inbox,
  Sparkles,
  Tags,
} from 'lucide-react';
import { Card, CardBody, CardHeader } from '../../components/ui/card';
import { Skeleton } from '../../components/ui/skeleton';
import { EmptyState } from '../../components/shared/empty-state';
import { ErrorState } from '../../components/shared/error-state';
import { PageHeader } from '../../components/shared/page-header';
import { InquiryStatusBadge, PublishStatusBadge } from '../../components/shared/status-badge';
import { useDashboardStats } from '../../features/dashboard/api';
import { inquiryStatuses } from '../../features/inquiries/api';
import { formatBytes, formatDateTime } from '../../lib/format';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const stats = useDashboardStats();

  if (stats.isPending) {
    return (
      <div>
        <PageHeader title={t('dashboard.title')} description={t('dashboard.subtitle')} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="mt-4 h-64 w-full" />
      </div>
    );
  }

  if (stats.isError) {
    return (
      <div>
        <PageHeader title={t('dashboard.title')} />
        <ErrorState error={stats.error} onRetry={() => void stats.refetch()} />
      </div>
    );
  }

  const data = stats.data;

  const cards = [
    {
      label: t('dashboard.cards.projects'),
      value: data.projects.total,
      detail: t('dashboard.cards.projectsDetail', {
        published: data.projects.published,
        draft: data.projects.draft,
      }),
      icon: FolderKanban,
      to: '/admin/projects',
    },
    {
      label: t('dashboard.cards.services'),
      value: data.services.total,
      detail: t('dashboard.cards.servicesDetail', { active: data.services.active }),
      icon: Sparkles,
      to: '/admin/services',
    },
    {
      label: t('dashboard.cards.categories'),
      value: data.categories.total,
      detail: t('dashboard.cards.categoriesDetail', { active: data.categories.active }),
      icon: Tags,
      to: '/admin/categories',
    },
    {
      label: t('dashboard.cards.media'),
      value: data.media.total,
      detail: formatBytes(data.media.totalBytes),
      icon: Images,
      to: '/admin/media',
    },
  ];

  return (
    <div>
      <PageHeader title={t('dashboard.title')} description={t('dashboard.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to} className="block">
              <Card className="h-full transition-colors hover:border-slate-300">
                <CardBody>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <Icon aria-hidden className="size-4 text-slate-400" />
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{card.value}</p>
                  <p className="text-xs text-slate-500" dir="auto">
                    {card.detail}
                  </p>
                </CardBody>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t('dashboard.inquiries.title')}
            description={t('dashboard.inquiries.description', {
              total: data.inquiries.total,
              fresh: data.inquiries.new,
            })}
            actions={
              <Link
                to="/admin/inquiries"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {t('common.viewAll')}
                <ArrowRight aria-hidden className="size-3.5 rtl:rotate-180" />
              </Link>
            }
          />
          <CardBody className="pt-3">
            <ul className="mb-4 flex flex-wrap gap-2">
              {inquiryStatuses.map((status) => (
                <li
                  key={status}
                  className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600"
                >
                  <InquiryStatusBadge status={status} />
                  <span className="font-semibold text-slate-800">
                    {data.inquiries.byStatus[status] ?? 0}
                  </span>
                </li>
              ))}
            </ul>

            {data.recentInquiries.length === 0 ? (
              <EmptyState title={t('dashboard.inquiries.empty')} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.recentInquiries.map((inquiry) => (
                  <li key={inquiry.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/inquiries/${inquiry.id}`}
                        className="block truncate text-sm font-medium text-slate-900 hover:underline"
                      >
                        {inquiry.fullName}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {inquiry.service ?? t('dashboard.inquiries.noService')} ·{' '}
                        {formatDateTime(inquiry.createdAt, i18n.language)}
                      </p>
                    </div>
                    <InquiryStatusBadge status={inquiry.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t('dashboard.projects.title')}
            actions={
              <Link
                to="/admin/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {t('common.viewAll')}
                <ArrowRight aria-hidden className="size-3.5 rtl:rotate-180" />
              </Link>
            }
          />
          <CardBody className="pt-3">
            {data.recentProjects.length === 0 ? (
              <EmptyState
                title={t('dashboard.projects.empty')}
                description={t('dashboard.projects.emptyBody')}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.recentProjects.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/projects/${project.id}`}
                        className="block truncate text-sm font-medium text-slate-900 hover:underline"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(project.updatedAt, i18n.language)}
                      </p>
                    </div>
                    <PublishStatusBadge status={project.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Inbox aria-hidden className="size-4 text-slate-400" />
            {t('dashboard.unreadHint', { count: data.inquiries.new })}
          </div>
          <Link
            to="/admin/inquiries?status=new"
            className="text-xs font-medium text-slate-700 underline-offset-2 hover:underline"
          >
            {t('dashboard.openNewInquiries')}
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
