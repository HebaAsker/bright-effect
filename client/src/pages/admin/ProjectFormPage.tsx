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
import { useServiceOptions } from '../../features/services/api';
import {
  useCreateProject,
  useProjectDetail,
  useUpdateProject,
  type ProjectAdmin,
} from '../../features/projects/api';
import { createProjectSchema, type ProjectFormValues } from '../../features/projects/schemas';
import { applyServerErrors, messageFor } from '../../lib/errors';
import { ApiError } from '../../api/httpClient';

const emptyValues: ProjectFormValues = {
  title: { ar: '', en: '' },
  slug: '',
  excerpt: { ar: '', en: '' },
  description: { ar: '', en: '' },
  clientId: null,
  clientName: { ar: '', en: '' },
  categoryIds: [],
  serviceIds: [],
  coverImageId: '',
  galleryIds: [],
  featured: false,
  status: 'draft',
  completedAt: '',
  externalUrl: '',
  order: 0,
  seo: { title: { ar: '', en: '' }, description: { ar: '', en: '' }, ogImageId: null },
};

function toFormValues(project: ProjectAdmin): ProjectFormValues {
  return {
    title: project.title,
    slug: project.slug,
    excerpt: project.excerpt,
    description: project.description,
    clientId: project.clientId,
    clientName: project.clientName ?? { ar: '', en: '' },
    categoryIds: project.categoryIds,
    serviceIds: project.serviceIds,
    coverImageId: project.coverImageId,
    galleryIds: project.galleryIds,
    featured: project.featured,
    status: project.status,
    completedAt: project.completedAt ? project.completedAt.slice(0, 10) : '',
    externalUrl: project.externalUrl ?? '',
    order: project.order,
    seo: {
      title: project.seo?.title ?? { ar: '', en: '' },
      description: project.seo?.description ?? { ar: '', en: '' },
      ogImageId: project.seo?.ogImageId ?? null,
    },
  };
}

export function ProjectFormPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const detail = useProjectDetail(id);
  const categories = useCategoryOptions();
  const services = useServiceOptions();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();

  const [formError, setFormError] = useState<string | null>(null);
  const [missingTranslations, setMissingTranslations] = useState<string[]>([]);

  const schema = useMemo(() => createProjectSchema(t), [t]);
  const form = useForm<ProjectFormValues>({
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
      excerpt: values.excerpt,
      description: values.description,
      clientId: values.clientId,
      clientName: values.clientName,
      categoryIds: values.categoryIds,
      serviceIds: values.serviceIds,
      coverImageId: values.coverImageId,
      galleryIds: values.galleryIds,
      featured: values.featured,
      status: values.status,
      completedAt: values.completedAt ? values.completedAt : null,
      externalUrl: values.externalUrl ? values.externalUrl : null,
      order: values.order,
      seo: values.seo,
    };

    try {
      if (isEdit && id) {
        await updateProject.mutateAsync({ id, body: payload });
      } else {
        await createProject.mutateAsync(payload);
      }
      toast.show('success', t(isEdit ? 'projects.updated' : 'projects.created'));
      navigate('/admin/projects');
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

  const saving = createProject.isPending || updateProject.isPending;

  return (
    <EditingLanguageProvider>
      <form onSubmit={onSubmit} noValidate>
        <PageHeader
          title={isEdit ? t('projects.editTitle') : t('projects.new')}
          description={t('projects.formSubtitle')}
          actions={
            <>
              <Link to="/admin/projects">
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
          <Alert tone="error" className="mb-4" title={t('projects.missingTranslations')}>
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
            <CardHeader title={t('projects.sections.basics')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <LocalizedField control={form.control} name="title" label={t('projects.fields.title')} required />
              <Field
                label={t('projects.fields.slug')}
                htmlFor="slug"
                error={form.formState.errors.slug?.message}
                hint={t('projects.fields.slugHint')}
              >
                <Input id="slug" dir="ltr" {...form.register('slug')} />
              </Field>
              <LocalizedField
                control={form.control}
                name="excerpt"
                label={t('projects.fields.excerpt')}
                required
                multiline
                rows={3}
                maxLength={4000}
                hint={t('projects.fields.excerptHint')}
              />
              <LocalizedField
                control={form.control}
                name="description"
                label={t('projects.fields.description')}
                required
                multiline
                rows={8}
                hint={t('projects.fields.descriptionHint')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('projects.sections.classification')}
              description={t('projects.sections.classificationHint')}
            />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">
                  {t('projects.fields.categories')}
                  <span className="ms-1 text-red-600">*</span>
                </p>
                {categories.isPending ? (
                  <Skeleton className="h-24 w-full" />
                ) : (categories.data?.data.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('projects.fields.noCategories')}{' '}
                    <Link to="/admin/categories" className="underline">
                      {t('nav.categories')}
                    </Link>
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {(categories.data?.data ?? []).map((category) => (
                      <label
                        key={category.id}
                        className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          value={category.id}
                          className="size-4 accent-slate-900"
                          {...form.register('categoryIds')}
                        />
                        <span>{i18n.language === 'en' ? category.name.en : category.name.ar}</span>
                      </label>
                    ))}
                  </div>
                )}
                {form.formState.errors.categoryIds ? (
                  <p className="mt-1 text-xs text-red-600">
                    {form.formState.errors.categoryIds.message}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-800">
                  {t('projects.fields.services')}
                </p>
                {services.isPending ? (
                  <Skeleton className="h-24 w-full" />
                ) : (services.data?.data.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">{t('projects.fields.noServices')}</p>
                ) : (
                  <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {(services.data?.data ?? []).map((service) => (
                      <label
                        key={service.id}
                        className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          value={service.id}
                          className="size-4 accent-slate-900"
                          {...form.register('serviceIds')}
                        />
                        <span>{i18n.language === 'en' ? service.title.en : service.title.ar}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <LocalizedField
                control={form.control}
                name="clientName"
                label={t('projects.fields.clientName')}
                hint={t('projects.fields.clientNameHint')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('projects.sections.media')} />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <div>
                <ImageField
                  label={t('projects.fields.coverImage')}
                  required
                  value={form.watch('coverImageId') || null}
                  onChange={(value) => form.setValue('coverImageId', value ?? '', { shouldValidate: true })}
                  error={form.formState.errors.coverImageId?.message}
                />
              </div>
              <GalleryField
                label={t('projects.fields.gallery')}
                value={form.watch('galleryIds')}
                onChange={(ids) => form.setValue('galleryIds', ids)}
                hint={t('projects.fields.galleryHint')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('projects.sections.publishing')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label={t('projects.fields.status')} htmlFor="status">
                <Select id="status" {...form.register('status')}>
                  <option value="draft">{t('common.status.draft')}</option>
                  <option value="published">{t('common.status.published')}</option>
                </Select>
              </Field>

              <Field
                label={t('projects.fields.completedAt')}
                htmlFor="completedAt"
                error={form.formState.errors.completedAt?.message}
                hint={t('validation.dateFormat')}
              >
                <Input id="completedAt" type="date" dir="ltr" {...form.register('completedAt')} />
              </Field>

              <Field
                label={t('projects.fields.externalUrl')}
                htmlFor="externalUrl"
                error={form.formState.errors.externalUrl?.message}
              >
                <Input id="externalUrl" dir="ltr" placeholder="https://" {...form.register('externalUrl')} />
              </Field>

              <Field
                label={t('projects.fields.order')}
                htmlFor="order"
                error={form.formState.errors.order?.message}
                hint={t('projects.fields.orderHint')}
              >
                <Input id="order" type="number" min={0} dir="ltr" {...form.register('order', { valueAsNumber: true })} />
              </Field>

              <label className="flex items-center gap-2 text-sm text-slate-800">
                <input type="checkbox" className="size-4 accent-slate-900" {...form.register('featured')} />
                {t('projects.fields.featured')}
              </label>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('common.seo')}
              description={t('common.seoHint')}
            />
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
          <Link to="/admin/projects">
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
