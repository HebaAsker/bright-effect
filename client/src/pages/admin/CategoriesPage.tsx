import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Dialog } from '../../components/ui/dialog';
import { Alert } from '../../components/ui/alert';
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
import { ImageField, MediaThumb } from '../../components/shared/image-field';
import {
  EditingLanguageProvider,
  FormLanguageTabs,
  LocalizedField,
} from '../../components/shared/localized-field';
import {
  useCategoriesList,
  useCreateCategory,
  useDeleteCategory,
  useReorderCategories,
  useSetCategoryActive,
  useUpdateCategory,
  type CategoryAdmin,
} from '../../features/categories/api';
import { createCategorySchema, type CategoryFormValues } from '../../features/categories/schemas';
import { applyServerErrors, messageFor } from '../../lib/errors';

const emptyValues: CategoryFormValues = {
  name: { ar: '', en: '' },
  slug: '',
  description: { ar: '', en: '' },
  imageId: null,
  order: 0,
  isActive: true,
};

export function CategoriesPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState<'' | 'true' | 'false'>('');
  const [editing, setEditing] = useState<CategoryAdmin | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CategoryAdmin | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = useCategoriesList({
    page,
    limit: 20,
    search: search || undefined,
    isActive: isActive || undefined,
  });
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const setActive = useSetCategoryActive();
  const reorder = useReorderCategories();

  const schema = useMemo(() => createCategorySchema(t), [t]);
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!dialogOpen) return;
    setFormError(null);
    form.reset(
      editing
        ? {
            name: editing.name,
            slug: editing.slug,
            description: editing.description ?? { ar: '', en: '' },
            imageId: editing.imageId,
            order: editing.order,
            isActive: editing.isActive,
          }
        : { ...emptyValues, order: categories.data?.meta?.total ?? 0 },
    );
  }, [dialogOpen, editing, form, categories.data?.meta?.total]);

  const name = (category: CategoryAdmin) =>
    i18n.language === 'en' ? category.name.en : category.name.ar;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const payload = {
      name: values.name,
      ...(values.slug.trim() ? { slug: values.slug.trim() } : {}),
      description: values.description,
      imageId: values.imageId,
      order: values.order,
      isActive: values.isActive,
    };

    try {
      if (editing) {
        await updateCategory.mutateAsync({ id: editing.id, body: payload });
      } else {
        await createCategory.mutateAsync(payload);
      }
      toast.show('success', t(editing ? 'categories.updated' : 'categories.created'));
      setDialogOpen(false);
      setEditing(null);
    } catch (error) {
      const unplaced = applyServerErrors(
        error,
        (path, message) => form.setError(path as never, { message }),
        Object.keys(form.formState.errors),
      );
      setFormError(unplaced.length > 0 ? unplaced.join(' · ') : messageFor(error, t));
    }
  });

  const move = (category: CategoryAdmin, direction: -1 | 1) => {
    const list = categories.data?.data ?? [];
    const index = list.findIndex((item) => item.id === category.id);
    const neighbour = list[index + direction];
    if (!neighbour) return;

    reorder.mutate(
      [
        { id: category.id, order: neighbour.order },
        { id: neighbour.id, order: category.order },
      ],
      {
        onSuccess: () => toast.show('success', t('categories.reordered')),
        onError: (error) => toast.show('error', messageFor(error, t)),
      },
    );
  };

  const list = categories.data?.data ?? [];

  return (
    <div>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.subtitle')}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus aria-hidden className="size-4" />
            {t('categories.new')}
          </Button>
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
            placeholder={t('categories.searchPlaceholder')}
          />
          <div className="flex items-center gap-1 rounded-md border border-slate-300 p-0.5">
            {(
              [
                { value: '', label: t('common.all') },
                { value: 'true', label: t('common.active') },
                { value: 'false', label: t('common.inactive') },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setIsActive(option.value);
                  setPage(1);
                }}
                className={
                  isActive === option.value
                    ? 'rounded bg-slate-900 px-2.5 py-1 text-xs text-white'
                    : 'rounded px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100'
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {categories.isPending ? (
          <TableSkeleton rows={5} columns={4} />
        ) : categories.isError ? (
          <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            title={t('categories.emptyTitle')}
            description={t('categories.emptyBody')}
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                <Plus aria-hidden className="size-4" />
                {t('categories.new')}
              </Button>
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>{t('categories.columns.category')}</TH>
                  <TH>{t('categories.columns.order')}</TH>
                  <TH>{t('categories.columns.status')}</TH>
                  <TH className="text-end">{t('common.actions')}</TH>
                </TR>
              </THead>
              <TBody>
                {list.map((category, index) => (
                  <TR key={category.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        {category.imageId ? (
                          <MediaThumb
                            id={category.imageId}
                            className="size-10 shrink-0 border border-slate-200"
                          />
                        ) : (
                          <span className="size-10 shrink-0 rounded border border-dashed border-slate-300" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{name(category)}</p>
                          <p className="truncate text-xs text-slate-500" dir="ltr">
                            /{category.slug}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={index === 0 || reorder.isPending}
                          onClick={() => move(category, -1)}
                          title={t('common.moveUp')}
                        >
                          <ArrowUp aria-hidden className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={index === list.length - 1 || reorder.isPending}
                          onClick={() => move(category, 1)}
                          title={t('common.moveDown')}
                        >
                          <ArrowDown aria-hidden className="size-3.5" />
                        </Button>
                        <span className="text-xs text-slate-500">{category.order}</span>
                      </div>
                    </TD>
                    <TD>
                      <button
                        type="button"
                        onClick={() =>
                          setActive.mutate(
                            { id: category.id, isActive: !category.isActive },
                            {
                              onSuccess: () => toast.show('success', t('categories.statusChanged')),
                              onError: (error) => toast.show('error', messageFor(error, t)),
                            },
                          )
                        }
                        title={t('common.toggleStatus')}
                      >
                        <ActiveBadge active={category.isActive} />
                      </button>
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(category);
                            setDialogOpen(true);
                          }}
                          title={t('common.edit')}
                        >
                          <Pencil aria-hidden className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingDelete(category)}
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

            {categories.data?.meta ? (
              <Pagination
                meta={categories.data.meta}
                onPageChange={setPage}
                disabled={categories.isFetching}
              />
            ) : null}
          </>
        )}
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditing(null);
        }}
        title={editing ? t('categories.editTitle') : t('categories.new')}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDialogOpen(false);
                setEditing(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              loading={createCategory.isPending || updateCategory.isPending}
              onClick={() => void onSubmit()}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <EditingLanguageProvider>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="flex justify-end">
              <FormLanguageTabs />
            </div>

            {formError ? <Alert tone="error">{formError}</Alert> : null}

            <LocalizedField control={form.control} name="name" label={t('categories.fields.name')} required />
            <LocalizedField
              control={form.control}
              name="description"
              label={t('categories.fields.description')}
              multiline
              rows={3}
            />

            <Field
              label={t('categories.fields.slug')}
              htmlFor="category-slug"
              error={form.formState.errors.slug?.message}
              hint={t('categories.fields.slugHint')}
            >
              <Input id="category-slug" dir="ltr" {...form.register('slug')} />
            </Field>

            <ImageField
              label={t('categories.fields.image')}
              value={form.watch('imageId')}
              onChange={(value) => form.setValue('imageId', value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('categories.fields.order')}
                htmlFor="category-order"
                error={form.formState.errors.order?.message}
              >
                <Input
                  id="category-order"
                  type="number"
                  min={0}
                  dir="ltr"
                  {...form.register('order', { valueAsNumber: true })}
                />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-800">
                <input type="checkbox" className="size-4 accent-slate-900" {...form.register('isActive')} />
                {t('common.active')}
              </label>
            </div>
          </form>
        </EditingLanguageProvider>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('categories.deleteTitle')}
        message={t('categories.deleteMessage', {
          title: pendingDelete ? name(pendingDelete) : '',
        })}
        confirmLabel={t('common.delete')}
        loading={deleteCategory.isPending}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteCategory.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.show('success', t('categories.deleted'));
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
