import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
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
import { PublishStatusBadge } from '../../components/shared/status-badge';
import { SearchInput } from '../../components/shared/search-input';
import { MediaThumb } from '../../components/shared/image-field';
import { useCategoryOptions } from '../../features/categories/api';
import {
  useDeleteProject,
  useProjectsList,
  useSetProjectFeatured,
  useSetProjectStatus,
  type ProjectAdmin,
} from '../../features/projects/api';
import { formatDateTime } from '../../lib/format';
import { messageFor } from '../../lib/errors';

export function ProjectsPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | 'draft' | 'published'>('');
  const [category, setCategory] = useState('');
  const [pendingDelete, setPendingDelete] = useState<ProjectAdmin | null>(null);

  const categories = useCategoryOptions();
  const projects = useProjectsList({
    page,
    limit: 20,
    search: search || undefined,
    status: status || undefined,
    category: category || undefined,
    sort: '-createdAt',
  });

  const setStatusMutation = useSetProjectStatus();
  const setFeaturedMutation = useSetProjectFeatured();
  const deleteMutation = useDeleteProject();

  const title = (project: ProjectAdmin) =>
    i18n.language === 'en' ? project.title.en : project.title.ar;

  const toggleStatus = (project: ProjectAdmin) => {
    const next = project.status === 'published' ? 'draft' : 'published';
    setStatusMutation.mutate(
      { id: project.id, status: next },
      {
        onSuccess: () => toast.show('success', t('projects.statusChanged', { status: t(`common.status.${next}`) })),
        onError: (error) => toast.show('error', messageFor(error, t)),
      },
    );
  };

  const toggleFeatured = (project: ProjectAdmin) => {
    setFeaturedMutation.mutate(
      { id: project.id, featured: !project.featured },
      {
        onSuccess: () => toast.show('success', t('projects.featuredChanged')),
        onError: (error) => toast.show('error', messageFor(error, t)),
      },
    );
  };

  return (
    <div>
      <PageHeader
        title={t('projects.title')}
        description={t('projects.subtitle')}
        actions={
          <Link to="/admin/projects/new">
            <Button>
              <Plus aria-hidden className="size-4" />
              {t('projects.new')}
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
            placeholder={t('projects.searchPlaceholder')}
          />

          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as '' | 'draft' | 'published');
              setPage(1);
            }}
            className="w-auto min-w-36"
            aria-label={t('projects.filters.status')}
          >
            <option value="">{t('projects.filters.allStatuses')}</option>
            <option value="published">{t('common.status.published')}</option>
            <option value="draft">{t('common.status.draft')}</option>
          </Select>

          <Select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="w-auto min-w-40"
            aria-label={t('projects.filters.category')}
          >
            <option value="">{t('projects.filters.allCategories')}</option>
            {(categories.data?.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {i18n.language === 'en' ? item.name.en : item.name.ar}
              </option>
            ))}
          </Select>
        </div>

        {projects.isPending ? (
          <TableSkeleton rows={6} columns={5} />
        ) : projects.isError ? (
          <ErrorState error={projects.error} onRetry={() => void projects.refetch()} />
        ) : projects.data.data.length === 0 ? (
          <EmptyState
            title={t('projects.emptyTitle')}
            description={t('projects.emptyBody')}
            action={
              <Link to="/admin/projects/new">
                <Button size="sm">
                  <Plus aria-hidden className="size-4" />
                  {t('projects.new')}
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>{t('projects.columns.project')}</TH>
                  <TH>{t('projects.columns.status')}</TH>
                  <TH>{t('projects.columns.featured')}</TH>
                  <TH>{t('projects.columns.updated')}</TH>
                  <TH className="text-end">{t('common.actions')}</TH>
                </TR>
              </THead>
              <TBody>
                {projects.data.data.map((project) => (
                  <TR key={project.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <MediaThumb
                          id={project.coverImageId}
                          className="size-10 shrink-0 border border-slate-200"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/projects/${project.id}`}
                            className="block truncate font-medium text-slate-900 hover:underline"
                          >
                            {title(project)}
                          </Link>
                          <p className="truncate text-xs text-slate-500" dir="ltr">
                            /{project.slug}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <PublishStatusBadge status={project.status} />
                    </TD>
                    <TD>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleFeatured(project)}
                        aria-pressed={project.featured}
                        title={t('projects.toggleFeatured')}
                      >
                        <Star
                          aria-hidden
                          className={
                            project.featured
                              ? 'size-4 fill-amber-400 text-amber-500'
                              : 'size-4 text-slate-300'
                          }
                        />
                      </Button>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(project.updatedAt, i18n.language)}
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleStatus(project)}
                          loading={
                            setStatusMutation.isPending &&
                            setStatusMutation.variables?.id === project.id
                          }
                        >
                          {project.status === 'published'
                            ? t('projects.unpublish')
                            : t('projects.publish')}
                        </Button>
                        <Link to={`/admin/projects/${project.id}`}>
                          <Button size="sm" variant="ghost" title={t('common.edit')}>
                            <Pencil aria-hidden className="size-3.5" />
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingDelete(project)}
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

            {projects.data.meta ? (
              <Pagination
                meta={projects.data.meta}
                onPageChange={setPage}
                disabled={projects.isFetching}
              />
            ) : null}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('projects.deleteTitle')}
        message={t('projects.deleteMessage', { title: pendingDelete ? title(pendingDelete) : '' })}
        confirmLabel={t('common.delete')}
        loading={deleteMutation.isPending}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteMutation.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.show('success', t('projects.deleted'));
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
