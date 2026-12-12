import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Save } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardBody, CardHeader } from '../../components/ui/card';
import { Alert } from '../../components/ui/alert';
import { Skeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { PageHeader } from '../../components/shared/page-header';
import { ErrorState } from '../../components/shared/error-state';
import { PublishStatusBadge } from '../../components/shared/status-badge';
import { ImageField } from '../../components/shared/image-field';
import {
  EditingLanguageProvider,
  FormLanguageTabs,
  LocalizedField,
} from '../../components/shared/localized-field';
import { SectionEditor, TeamEditor, ValueListEditor } from '../../features/pageContent/editors';
import {
  usePageQuery,
  useSetPageStatus,
  useSetSectionOrder,
  useSetSectionVisibility,
  useUpdatePage,
  type AdminPage,
  type PageKey,
  type PageWriteBody,
} from '../../features/pageContent/api';
import { createPageSchema, type PageFormValues } from '../../features/pageContent/schemas';
import { applyServerErrors, messageFor } from '../../lib/errors';
import { ApiError } from '../../api/httpClient';
import { cn } from '../../lib/cn';

const emptyPair = { ar: '', en: '' };

function toFormValues(page: AdminPage): PageFormValues {
  return {
    sections: page.sections.map((section) => ({
      key: section.key,
      isVisible: section.isVisible,
      order: section.order,
      title: section.title ?? emptyPair,
      subtitle: section.subtitle ?? emptyPair,
      body: section.body ?? emptyPair,
      backgroundImageId: section.backgroundImageId,
      imageIds: section.imageIds,
      videoUrl: section.videoUrl ?? '',
      ctaLabel: section.ctaLabel ?? emptyPair,
      ctaUrl: section.ctaUrl ?? '',
      items: section.items,
      statistics: section.statistics,
    })),
    introduction: page.introduction ?? emptyPair,
    story: page.story ?? emptyPair,
    mission: page.mission ?? emptyPair,
    vision: page.vision ?? emptyPair,
    values: page.values,
    strengths: page.strengths,
    teamMembers: page.teamMembers,
    seo: {
      title: page.seo?.title ?? emptyPair,
      description: page.seo?.description ?? emptyPair,
      ogImageId: page.seo?.ogImageId ?? null,
    },
  };
}

function toBody(values: PageFormValues): PageWriteBody {
  return {
    sections: values.sections.map((section, index) => ({
      key: section.key,
      isVisible: section.isVisible,
      order: index,
      title: section.title,
      subtitle: section.subtitle,
      body: section.body,
      backgroundImageId: section.backgroundImageId,
      imageIds: section.imageIds,
      videoUrl: section.videoUrl ? section.videoUrl : null,
      ctaLabel: section.ctaLabel,
      ctaUrl: section.ctaUrl ? section.ctaUrl : null,
      items: section.items.map((item, itemIndex) => ({ ...item, order: itemIndex })),
      statistics: section.statistics.map((statistic, statisticIndex) => ({
        ...statistic,
        order: statisticIndex,
      })),
    })),
    introduction: values.introduction,
    story: values.story,
    mission: values.mission,
    vision: values.vision,
    values: values.values.map((item, index) => ({ ...item, order: index })),
    strengths: values.strengths.map((item, index) => ({ ...item, order: index })),
    teamMembers: values.teamMembers.map((member, index) => ({ ...member, order: index })),
    seo: values.seo,
  };
}

export function ContentPage() {
  const { t } = useTranslation();
  const { key: rawKey } = useParams<{ key: string }>();
  const pageKey: PageKey = rawKey === 'about' ? 'about' : 'home';
  const toast = useToast();

  const page = usePageQuery(pageKey);
  const updatePage = useUpdatePage(pageKey);
  const setOrder = useSetSectionOrder(pageKey);
  const setVisibility = useSetSectionVisibility(pageKey);
  const setStatus = useSetPageStatus(pageKey);

  const [formError, setFormError] = useState<string | null>(null);
  const [missingTranslations, setMissingTranslations] = useState<string[]>([]);
  const initializedFor = useRef<PageKey | null>(null);

  const schema = useMemo(() => createPageSchema(t), [t]);
  const form = useForm<PageFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sections: [],
      introduction: emptyPair,
      story: emptyPair,
      mission: emptyPair,
      vision: emptyPair,
      values: [],
      strengths: [],
      teamMembers: [],
      seo: { title: emptyPair, description: emptyPair, ogImageId: null },
    },
  });

  useEffect(() => {
    if (!page.data) return;
    if (initializedFor.current === page.data.key) return;
    form.reset(toFormValues(page.data));
    initializedFor.current = page.data.key;
  }, [page.data, form]);

  useEffect(() => {
    initializedFor.current = null;
    setFormError(null);
    setMissingTranslations([]);
  }, [pageKey]);

  const sections = form.watch('sections');

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    const current = form.getValues('sections');
    if (!current[target]) return;

    const next = [...current];
    const a = next[index];
    const b = next[target];
    if (!a || !b) return;
    next[index] = b;
    next[target] = a;

    const renumbered = next.map((section, order) => ({ ...section, order }));
    form.setValue('sections', renumbered, { shouldDirty: true });

    setOrder.mutate(
      renumbered.map((section) => section.key),
      {
        onSuccess: () => toast.show('success', t('content.orderSaved')),
        onError: (error) => {
          form.setValue('sections', current);
          toast.show('error', messageFor(error, t));
        },
      },
    );
  };

  const toggleVisibility = (index: number, isVisible: boolean) => {
    const section = form.getValues(`sections.${index}`);
    if (!section) return;
    form.setValue(`sections.${index}.isVisible`, isVisible, { shouldDirty: true });

    setVisibility.mutate(
      { sectionKey: section.key, isVisible },
      {
        onSuccess: () => toast.show('success', t('content.visibilitySaved')),
        onError: (error) => {
          form.setValue(`sections.${index}.isVisible`, !isVisible);
          toast.show('error', messageFor(error, t));
        },
      },
    );
  };

  const changeStatus = (status: 'draft' | 'published') => {
    setMissingTranslations([]);
    setStatus.mutate(status, {
      onSuccess: () => toast.show('success', t(`content.statusSaved`)),
      onError: (error) => {
        const details = (error instanceof ApiError ? error.details : null) as
          | { missingTranslations?: string[] }
          | null;
        if (details?.missingTranslations) setMissingTranslations(details.missingTranslations);
        toast.show('error', messageFor(error, t));
      },
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setMissingTranslations([]);
    try {
      await updatePage.mutateAsync(toBody(values));
      toast.show('success', t('content.saved'));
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

  if (page.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (page.isError) {
    return <ErrorState error={page.error} onRetry={() => void page.refetch()} />;
  }

  const status = page.data.status;

  return (
    <EditingLanguageProvider>
      <form onSubmit={onSubmit} noValidate>
        <PageHeader
          title={t('content.title')}
          description={t('content.subtitle')}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                type="button"
                loading={setStatus.isPending}
                onClick={() => changeStatus(status === 'published' ? 'draft' : 'published')}
              >
                {status === 'published' ? (
                  <EyeOff aria-hidden className="size-4" />
                ) : (
                  <Eye aria-hidden className="size-4" />
                )}
                {status === 'published' ? t('content.unpublish') : t('content.publish')}
              </Button>
              <Button type="submit" size="sm" loading={updatePage.isPending}>
                <Save aria-hidden className="size-4" />
                {t('common.save')}
              </Button>
            </>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-white p-0.5">
            {(['home', 'about'] as const).map((key) => (
              <NavLink
                key={key}
                to={`/admin/content/${key}`}
                className={({ isActive }) =>
                  cn(
                    'rounded px-3 py-1 text-xs font-medium',
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
                  )
                }
              >
                {t(`content.pages.${key}`)}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <PublishStatusBadge status={status} />
            <FormLanguageTabs />
          </div>
        </div>

        {formError ? (
          <Alert tone="error" className="mb-4">
            {formError}
          </Alert>
        ) : null}

        {missingTranslations.length > 0 ? (
          <Alert tone="error" className="mb-4" title={t('content.missingTranslations')}>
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
            <CardHeader
              title={t('content.sectionsTitle')}
              description={t('content.sectionsHint')}
            />
            <CardBody className="space-y-2">
              {sections.length === 0 ? (
                <p className="text-xs text-slate-500">{t('content.noSections')}</p>
              ) : (
                sections.map((section, index) => (
                  <SectionEditor
                    key={section.key}
                    form={form}
                    errors={form.formState.errors}
                    index={index}
                    sectionKey={section.key}
                    order={index}
                    isVisible={section.isVisible}
                    canMoveUp={index > 0}
                    canMoveDown={index < sections.length - 1}
                    onMove={(direction) => move(index, direction)}
                    onToggleVisibility={(visible) => toggleVisibility(index, visible)}
                  />
                ))
              )}
            </CardBody>
          </Card>

          {pageKey === 'about' ? (
            <>
              <Card>
                <CardHeader title={t('content.aboutFields')} />
                <CardBody className="grid gap-4 sm:grid-cols-2">
                  <LocalizedField
                    control={form.control}
                    name="introduction"
                    label={t('content.fields.introduction')}
                    multiline
                    rows={3}
                  />
                  <LocalizedField
                    control={form.control}
                    name="story"
                    label={t('content.fields.story')}
                    multiline
                    rows={3}
                  />
                  <LocalizedField
                    control={form.control}
                    name="mission"
                    label={t('content.fields.mission')}
                    multiline
                    rows={3}
                  />
                  <LocalizedField
                    control={form.control}
                    name="vision"
                    label={t('content.fields.vision')}
                    multiline
                    rows={3}
                  />
                </CardBody>
              </Card>

              <Card>
                <CardHeader title={t('content.aboutLists')} />
                <CardBody className="space-y-6">
                  <ValueListEditor form={form} name="values" label={t('content.fields.values')} />
                  <ValueListEditor
                    form={form}
                    name="strengths"
                    label={t('content.fields.strengths')}
                  />
                  <TeamEditor form={form} />
                </CardBody>
              </Card>
            </>
          ) : null}

          <Card>
            <CardHeader title={t('common.seo')} description={t('common.seoHint')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <LocalizedField
                control={form.control}
                name="seo.title"
                label={t('common.seoTitle')}
                maxLength={200}
              />
              <ImageField
                label={t('common.ogImage')}
                value={form.watch('seo.ogImageId')}
                onChange={(value) => form.setValue('seo.ogImageId', value, { shouldDirty: true })}
              />
              <LocalizedField
                control={form.control}
                name="seo.description"
                label={t('common.seoDescription')}
                multiline
                rows={3}
              />
            </CardBody>
          </Card>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit" size="sm" loading={updatePage.isPending}>
            <Save aria-hidden className="size-4" />
            {t('common.save')}
          </Button>
        </div>
      </form>
    </EditingLanguageProvider>
  );
}
