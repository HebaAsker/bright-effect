import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardBody, CardHeader } from '../../components/ui/card';
import { Input, Select } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Alert } from '../../components/ui/alert';
import { Skeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { PageHeader } from '../../components/shared/page-header';
import { ErrorState } from '../../components/shared/error-state';
import {
  EditingLanguageProvider,
  FormLanguageTabs,
  LocalizedField,
} from '../../components/shared/localized-field';
import { ImageField, GalleryField } from '../../components/shared/image-field';
import { useCategoryOptions } from '../../features/categories/api';
import { useProjectsList } from '../../features/projects/api';
import {
  useCreateService,
  useServiceDetail,
  useUpdateService,
  type ServiceAdmin,
} from '../../features/services/api';
import { createServiceSchema, type ServiceFormValues } from '../../features/services/schemas';
import { applyServerErrors, messageFor } from '../../lib/errors';
import { ApiError } from '../../api/httpClient';

const emptyValues: ServiceFormValues = {
  title: { ar: '', en: '' },
  slug: '',
  shortDescription: { ar: '', en: '' },
  description: { ar: '', en: '' },
  categoryId: '',
  coverImageId: '',
  galleryIds: [],
  relatedProjectIds: [],
  order: 0,
  isActive: true,
  seo: { title: { ar: '', en: '' }, description: { ar: '', en: '' }, ogImageId: null },
};

function toFormValues(service: ServiceAdmin): ServiceFormValues {
  return {
    title: service.title,
    slug: service.slug,
    shortDescription: service.shortDescription,
    description: service.description,
    categoryId: service.categoryId,
    coverImageId: service.coverImageId,
    galleryIds: service.galleryIds,
    relatedProjectIds: service.relatedProjectIds,
    order: service.order,
    isActive: service.isActive,
    seo: {
      title: service.seo?.title ?? { ar: '', en: '' },
      description: service.seo?.description ?? { ar: '', en: '' },
      ogImageId: service.seo?.ogImageId ?? null,
    },
  };
}

export function ServiceFormPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const detail = useServiceDetail(id);
  const categories = useCategoryOptions();
  const projects = useProjectsList({ page: 1, limit: 60, sort: '-createdAt' });
  const createService = useCreateService();
  const updateService = useUpdateService();

  const [formError, setFormError] = useState<string | null>(null);
  const [missingTranslations, setMissingTranslations] = useState<string[]>([]);

  const schema = useMemo(() => createServiceSchema(t), [t]);
  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (detail.data) form.reset(toFormValues(detail.data));
  }, [detail.data, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setMissingTranslations([]);

    const payload = {
      title: values.title,
      ...(values.slug.trim() ? { slug: values.slug.trim() } : {}),
      shortDescription: values.shortDescription,
      description: values.description,
      categoryId: values.categoryId,
      coverImageId: values.coverImageId,
      galleryIds: values.galleryIds,
      relatedProjectIds: values.relatedProjectIds,
      order: values.order,
      isActive: values.isActive,
      seo: values.seo,
    };

    try {
      if (isEdit && id) {
        await updateService.mutateAsync({ id, body: payload });
      } else {
        await createService.mutateAsync(payload);
      }
      toast.show('success', t(isEdit ? 'services.updated' : 'services.created'));
      navigate('/admin/services');
    } catch (error) {
      const details = (error instanceof ApiError ? error.details : null) as
        | { missingTranslations?: string[] }
        | null;
      if (details?.missingTranslations) setMissingTranslations(details.missingTranslations);

      const unplaced = applyServerErrors(
        error,
        (path, message) => form.setError(path as never, { message }),
        Object.keys(form.formState.errors),
      );
      setFormError(unplaced.length > 0 ? unplaced.join(' · ') : messageFor(error, t));
    }
  });

  if (isEdit && detail.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isEdit && detail.isError) {
    return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />;
  }

  const saving = createService.isPending || updateService.isPending;

  return (
    <EditingLanguageProvider>
      <form onSubmit={onSubmit} noValidate>
        <PageHeader
          title={isEdit ? t('services.editTitle') : t('services.new')}
          description={t('services.formSubtitle')}
          actions={
            <>
              <Link to="/admin/services">
                <Button variant="outline" size="sm">
                  <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
                  {t('common.back')}
                </Button>
              </Link>
              <Button type="submit" size="sm" loading={saving}>
                <Save aria-hidden className="size-4" />
                {t('common.save')}
              </Button>
            </>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <FormLanguageTabs />
          {detail.data ? (
            <p className="text-xs text-slate-500">
              {t('common.lastUpdated', {
                date: new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG' : 'en-GB', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(detail.data.updatedAt)),
              })}
            </p>
          ) : null}
        </div>

        {formError ? (
          <Alert tone="error" className="mb-4">
            {formError}
          </Alert>
        ) : null}

        {missingTranslations.length > 0 ? (
          <Alert tone="error" className="mb-4" title={t('services.missingTranslations')}>
            <ul className="list-inside list-disc text-xs">
              {missingTranslations.map((field) => (
                <li key={field} dir="ltr">
                  {field}
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('services.sections.basics')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <LocalizedField control={form.control} name="title" label={t('services.fields.title')} required />
              <Field
                label={t('services.fields.slug')}
                htmlFor="slug"
                error={form.formState.errors.slug?.message}
                hint={t('services.fields.slugHint')}
              >
                <Input id="slug" dir="ltr" {...form.register('slug')} />
              </Field>
              <LocalizedField
                control={form.control}
                name="shortDescription"
                label={t('services.fields.shortDescription')}
                required
                multiline
                rows={3}
                hint={t('services.fields.shortDescriptionHint')}
              />
              <LocalizedField
                control={form.control}
                name="description"
                label={t('services.fields.description')}
                required
                multiline
                rows={8}
                hint={t('services.fields.descriptionHint')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('services.sections.relations')} />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <Field
                label={t('services.fields.category')}
                htmlFor="categoryId"
                required
                error={form.formState.errors.categoryId?.message}
              >
                <Select id="categoryId" {...form.register('categoryId')}>
                  <option value="">{t('services.fields.chooseCategory')}</option>
                  {(categories.data?.data ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {i18n.language === 'en' ? category.name.en : category.name.ar}
                    </option>
                  ))}
                </Select>
              </Field>

              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">
                  {t('services.fields.relatedProjects')}
                </p>
                {projects.isPending ? (
                  <Skeleton className="h-24 w-full" />
                ) : (projects.data?.data.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">{t('services.fields.noProjects')}</p>
                ) : (
                  <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {(projects.data?.data ?? []).map((project) => (
                      <label
                        key={project.id}
                        className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          value={project.id}
                          className="size-4 accent-slate-900"
                          {...form.register('relatedProjectIds')}
                        />
                        <span>{i18n.language === 'en' ? project.title.en : project.title.ar}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('services.sections.media')} />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <ImageField
                label={t('services.fields.coverImage')}
                required
                value={form.watch('coverImageId') || null}
                onChange={(value) => form.setValue('coverImageId', value ?? '', { shouldValidate: true })}
                error={form.formState.errors.coverImageId?.message}
              />
              <GalleryField
                label={t('services.fields.gallery')}
                value={form.watch('galleryIds')}
                onChange={(ids) => form.setValue('galleryIds', ids)}
                hint={t('services.fields.galleryHint')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('services.sections.visibility')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('services.fields.order')}
                htmlFor="order"
                error={form.formState.errors.order?.message}
                hint={t('services.fields.orderHint')}
              >
                <Input id="order" type="number" min={0} dir="ltr" {...form.register('order', { valueAsNumber: true })} />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-800">
                <input type="checkbox" className="size-4 accent-slate-900" {...form.register('isActive')} />
                {t('services.fields.isActive')}
              </label>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('common.seo')} description={t('common.seoHint')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <LocalizedField
                control={form.control}
                name="seo.title"
                label={t('common.seoTitle')}
                maxLength={200}
              />
              <div>
                <ImageField
                  label={t('common.ogImage')}
                  value={form.watch('seo.ogImageId')}
                  onChange={(value) => form.setValue('seo.ogImageId', value)}
                />
              </div>
              <LocalizedField
                control={form.control}
                name="seo.description"
                label={t('common.seoDescription')}
                multiline
                rows={3}
                maxLength={4000}
              />
            </CardBody>
          </Card>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Link to="/admin/services">
            <Button variant="outline" size="sm">
              {t('common.cancel')}
            </Button>
          </Link>
          <Button type="submit" size="sm" loading={saving}>
            <Save aria-hidden className="size-4" />
            {t('common.save')}
          </Button>
        </div>
      </form>
    </EditingLanguageProvider>
  );
}
