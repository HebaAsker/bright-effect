import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Select } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/table';
import { TableSkeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { ConfirmDialog } from '../../components/shared/confirm-dialog';
import { EmptyState } from '../../components/shared/empty-state';
import { ErrorState } from '../../components/shared/error-state';
import { PageHeader } from '../../components/shared/page-header';
import { ActiveBadge } from '../../components/shared/status-badge';
import { SearchInput } from '../../components/shared/search-input';
import { MediaThumb } from '../../components/shared/image-field';
import { useCategoryOptions } from '../../features/categories/api';
import {
  useDeleteService,
  useServicesList,
  useSetServiceActive,
  type ServiceAdmin,
} from '../../features/services/api';
import { formatDateTime } from '../../lib/format';
import { messageFor } from '../../lib/errors';

export function ServicesPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [isActive, setIsActive] = useState<'' | 'true' | 'false'>('');
  const [pendingDelete, setPendingDelete] = useState<ServiceAdmin | null>(null);

  const categories = useCategoryOptions();
  const services = useServicesList({
    page,
    limit: 20,
    search: search || undefined,
    category: category || undefined,
    isActive: isActive || undefined,
    sort: 'order',
  });

  const setActive = useSetServiceActive();
  const deleteService = useDeleteService();

  const name = (service: ServiceAdmin) =>
    i18n.language === 'en' ? service.title.en : service.title.ar;

  const categoryName = (categoryId: string) => {
    const found = (categories.data?.data ?? []).find((item) => item.id === categoryId);
    if (!found) return '—';
    return i18n.language === 'en' ? found.name.en : found.name.ar;
  };

  return (
    <div>
      <PageHeader
        title={t('services.title')}
        description={t('services.subtitle')}
        actions={
          <Link to="/admin/services/new">
            <Button>
              <Plus aria-hidden className="size-4" />
              {t('services.new')}
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={t('services.searchPlaceholder')}
          />
          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="w-auto min-w-40"
            aria-label={t('services.filters.category')}
          >
            <option value="">{t('services.filters.allCategories')}</option>
            {(categories.data?.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {i18n.language === 'en' ? item.name.en : item.name.ar}
              </option>
            ))}
          </Select>
          <Select
            value={isActive}
            onChange={(event) => {
              setIsActive(event.target.value as '' | 'true' | 'false');
              setPage(1);
            }}
            className="w-auto min-w-32"
            aria-label={t('services.filters.status')}
          >
            <option value="">{t('services.filters.allStatuses')}</option>
            <option value="true">{t('common.active')}</option>
            <option value="false">{t('common.inactive')}</option>
          </Select>
        </div>

        {services.isPending ? (
          <TableSkeleton rows={5} columns={5} />
        ) : services.isError ? (
          <ErrorState error={services.error} onRetry={() => void services.refetch()} />
        ) : services.data.data.length === 0 ? (
          <EmptyState
            title={t('services.emptyTitle')}
            description={t('services.emptyBody')}
            action={
              <Link to="/admin/services/new">
                <Button size="sm">
                  <Plus aria-hidden className="size-4" />
                  {t('services.new')}
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>{t('services.columns.service')}</TH>
                  <TH>{t('services.columns.category')}</TH>
                  <TH>{t('services.columns.status')}</TH>
                  <TH>{t('services.columns.updated')}</TH>
                  <TH className="text-end">{t('common.actions')}</TH>
                </TR>
              </THead>
              <TBody>
                {services.data.data.map((service) => (
                  <TR key={service.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <MediaThumb
                          id={service.coverImageId}
                          className="size-10 shrink-0 border border-slate-200"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/services/${service.id}`}
                            className="block truncate font-medium text-slate-900 hover:underline"
                          >
                            {name(service)}
                          </Link>
                          <p className="truncate text-xs text-slate-500" dir="ltr">
                            /{service.slug}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-xs text-slate-600">{categoryName(service.categoryId)}</TD>
                    <TD>
                      <ActiveBadge active={service.isActive} />
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(service.updatedAt, i18n.language)}
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          loading={setActive.isPending && setActive.variables?.id === service.id}
                          onClick={() =>
                            setActive.mutate(
                              { id: service.id, isActive: !service.isActive },
                              {
                                onSuccess: () =>
                                  toast.show('success', t('services.statusChanged')),
                                onError: (error) => toast.show('error', messageFor(error, t)),
                              },
                            )
                          }
                        >
                          {service.isActive ? t('common.deactivate') : t('common.activate')}
                        </Button>
                        <Link to={`/admin/services/${service.id}`}>
                          <Button size="sm" variant="ghost" title={t('common.edit')}>
                            <Pencil aria-hidden className="size-3.5" />
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingDelete(service)}
                          title={t('common.delete')}
                        >
                          <Trash2 aria-hidden className="size-3.5 text-red-600" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>

            {services.data.meta ? (
              <Pagination
                meta={services.data.meta}
                onPageChange={setPage}
                disabled={services.isFetching}
              />
            ) : null}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('services.deleteTitle')}
        message={t('services.deleteMessage', { title: pendingDelete ? name(pendingDelete) : '' })}
        confirmLabel={t('common.delete')}
        loading={deleteService.isPending}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteService.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.show('success', t('services.deleted'));
              setPendingDelete(null);
            },
            onError: (error) => {
              toast.show('error', messageFor(error, t));
              setPendingDelete(null);
            },
          });
        }}
      />
    </div>
  );
}
