import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardBody, CardHeader } from '../../components/ui/card';
import { Input, Select } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Alert } from '../../components/ui/alert';
import { Skeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { PageHeader } from '../../components/shared/page-header';
import { ErrorState } from '../../components/shared/error-state';
import { ImageField } from '../../components/shared/image-field';
import {
  EditingLanguageProvider,
  FormLanguageTabs,
  LocalizedField,
} from '../../components/shared/localized-field';
import {
  socialPlatforms,
  useSettingsQuery,
  useUpdateSettings,
  type AdminSettings,
} from '../../features/settings/api';
import { createSettingsSchema, type SettingsFormValues } from '../../features/settings/schemas';
import { applyServerErrors, messageFor } from '../../lib/errors';

const emptyValues: SettingsFormValues = {
  companyName: { ar: '', en: '' },
  logoId: null,
  logoDarkId: null,
  faviconId: null,
  phones: [],
  whatsappNumber: '',
  email: '',
  address: { ar: '', en: '' },
  workingHours: { ar: '', en: '' },
  mapsUrl: '',
  socialLinks: [],
  seoDefaults: { title: { ar: '', en: '' }, description: { ar: '', en: '' }, ogImageId: null },
};

function toFormValues(settings: AdminSettings): SettingsFormValues {
  return {
    companyName: settings.companyName,
    logoId: settings.logoId,
    logoDarkId: settings.logoDarkId,
    faviconId: settings.faviconId,
    phones: settings.phones,
    whatsappNumber: settings.whatsappNumber ?? '',
    email: settings.email ?? '',
    address: settings.address ?? { ar: '', en: '' },
    workingHours: settings.workingHours ?? { ar: '', en: '' },
    mapsUrl: settings.mapsUrl ?? '',
    socialLinks: settings.socialLinks.map((link, index) => ({
      platform: link.platform,
      label: link.label ?? '',
      url: link.url,
      isVisible: link.isVisible,
      order: link.order ?? index,
    })),
    seoDefaults: {
      title: settings.seoDefaults.title ?? { ar: '', en: '' },
      description: settings.seoDefaults.description ?? { ar: '', en: '' },
      ogImageId: settings.seoDefaults.ogImageId,
    },
  };
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const settings = useSettingsQuery();
  const updateSettings = useUpdateSettings();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(() => createSettingsSchema(t), [t]);
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  const phones = useFieldArray({ control: form.control, name: 'phones' });
  const socialLinks = useFieldArray({ control: form.control, name: 'socialLinks' });

  useEffect(() => {
    if (settings.data) form.reset(toFormValues(settings.data));
  }, [settings.data, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);

    const payload = {
      companyName: values.companyName,
      logoId: values.logoId,
      logoDarkId: values.logoDarkId,
      faviconId: values.faviconId,
      phones: values.phones,
      whatsappNumber: values.whatsappNumber.trim() ? values.whatsappNumber.trim() : null,
      email: values.email.trim() ? values.email.trim() : null,
      address: values.address,
      workingHours: values.workingHours,
      mapsUrl: values.mapsUrl.trim() ? values.mapsUrl.trim() : null,
      socialLinks: values.socialLinks.map((link, index) => ({
        platform: link.platform,
        label: link.label || undefined,
        url: link.url,
        isVisible: link.isVisible,
        order: index,
      })),
      seoDefaults: values.seoDefaults,
    };

    try {
      await updateSettings.mutateAsync(payload);
      toast.show('success', t('settings.saved'));
    } catch (error) {
      const unplaced = applyServerErrors(
        error,
        (path, message) => form.setError(path as never, { message }),
        Object.keys(form.formState.errors),
      );
      setFormError(unplaced.length > 0 ? unplaced.join(' · ') : messageFor(error, t));
    }
  });

  if (settings.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (settings.isError) {
    return <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />;
  }

  return (
    <EditingLanguageProvider>
      <form onSubmit={onSubmit} noValidate>
        <PageHeader
          title={t('settings.title')}
          description={t('settings.subtitle')}
          actions={
            <Button type="submit" size="sm" loading={updateSettings.isPending}>
              <Save aria-hidden className="size-4" />
              {t('common.save')}
            </Button>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <FormLanguageTabs />
          {settings.data.updatedAt ? (
            <p className="text-xs text-slate-500">
              {t('common.lastUpdated', {
                date: new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG' : 'en-GB', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(settings.data.updatedAt)),
              })}
            </p>
          ) : (
            <p className="text-xs text-slate-500">{t('settings.firstSaveHint')}</p>
          )}
        </div>

        {formError ? (
          <Alert tone="error" className="mb-4">
            {formError}
          </Alert>
        ) : null}

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('settings.sections.identity')} />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <LocalizedField
                control={form.control}
                name="companyName"
                label={t('settings.fields.companyName')}
                required
              />
              <div className="grid grid-cols-3 gap-3">
                <ImageField
                  label={t('settings.fields.logo')}
                  value={form.watch('logoId')}
                  onChange={(value) => form.setValue('logoId', value)}
                />
                <ImageField
                  label={t('settings.fields.logoDark')}
                  value={form.watch('logoDarkId')}
                  onChange={(value) => form.setValue('logoDarkId', value)}
                />
                <ImageField
                  label={t('settings.fields.favicon')}
                  value={form.watch('faviconId')}
                  onChange={(value) => form.setValue('faviconId', value)}
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('settings.sections.contact')}
              description={t('settings.sections.contactHint')}
            />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('settings.fields.whatsapp')}
                htmlFor="whatsapp"
                error={form.formState.errors.whatsappNumber?.message}
                hint={t('settings.fields.whatsappHint')}
              >
                <Input id="whatsapp" dir="ltr" placeholder="201000000000" {...form.register('whatsappNumber')} />
              </Field>

              <Field
                label={t('settings.fields.email')}
                htmlFor="email"
                error={form.formState.errors.email?.message}
              >
                <Input id="email" type="email" dir="ltr" {...form.register('email')} />
              </Field>

              <LocalizedField
                control={form.control}
                name="address"
                label={t('settings.fields.address')}
                multiline
                rows={2}
              />

              <LocalizedField
                control={form.control}
                name="workingHours"
                label={t('settings.fields.workingHours')}
              />

              <Field
                label={t('settings.fields.mapsUrl')}
                htmlFor="mapsUrl"
                error={form.formState.errors.mapsUrl?.message}
              >
                <Input id="mapsUrl" dir="ltr" placeholder="https://" {...form.register('mapsUrl')} />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('settings.sections.phones')}
              description={t('settings.sections.phonesHint')}
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => phones.append({ label: { ar: '', en: '' }, number: '', isPrimary: false })}
                >
                  <Plus aria-hidden className="size-3.5" />
                  {t('common.add')}
                </Button>
              }
            />
            <CardBody className="space-y-4">
              {phones.fields.length === 0 ? (
                <p className="text-xs text-slate-500">{t('settings.noPhones')}</p>
              ) : null}

              {phones.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <LocalizedField
                    control={form.control}
                    name={`phones.${index}.label`}
                    label={t('settings.fields.phoneLabel')}
                    required
                  />
                  <Field
                    label={t('settings.fields.phoneNumber')}
                    htmlFor={`phone-${index}`}
                    required
                    error={form.formState.errors.phones?.[index]?.number?.message}
                  >
                    <Input id={`phone-${index}`} dir="ltr" {...form.register(`phones.${index}.number`)} />
                  </Field>
                  <div className="flex items-end gap-2 pb-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        className="size-4 accent-slate-900"
                        {...form.register(`phones.${index}.isPrimary`)}
                      />
                      {t('settings.fields.primary')}
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => phones.remove(index)}
                      title={t('common.remove')}
                    >
                      <Trash2 aria-hidden className="size-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('settings.sections.social')}
              description={t('settings.sections.socialHint')}
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    socialLinks.append({
                      platform: 'instagram',
                      label: '',
                      url: '',
                      isVisible: true,
                      order: socialLinks.fields.length,
                    })
                  }
                >
                  <Plus aria-hidden className="size-3.5" />
                  {t('common.add')}
                </Button>
              }
            />
            <CardBody className="space-y-4">
              {socialLinks.fields.length === 0 ? (
                <p className="text-xs text-slate-500">{t('settings.noSocialLinks')}</p>
              ) : null}

              {socialLinks.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-[10rem_1fr_auto]"
                >
                  <Field label={t('settings.fields.platform')} htmlFor={`platform-${index}`}>
                    <Select id={`platform-${index}`} {...form.register(`socialLinks.${index}.platform`)}>
                      {socialPlatforms.map((platform) => (
                        <option key={platform} value={platform}>
                          {t(`settings.platforms.${platform}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label={t('settings.fields.url')}
                    htmlFor={`social-url-${index}`}
                    required
                    error={form.formState.errors.socialLinks?.[index]?.url?.message}
                  >
                    <Input
                      id={`social-url-${index}`}
                      dir="ltr"
                      placeholder="https://"
                      {...form.register(`socialLinks.${index}.url`)}
                    />
                  </Field>

                  <div className="flex items-end gap-2 pb-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        className="size-4 accent-slate-900"
                        {...form.register(`socialLinks.${index}.isVisible`)}
                      />
                      {t('settings.fields.visible')}
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => socialLinks.remove(index)}
                      title={t('common.remove')}
                    >
                      <Trash2 aria-hidden className="size-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('settings.sections.seo')} description={t('common.seoHint')} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <LocalizedField
                control={form.control}
                name="seoDefaults.title"
                label={t('common.seoTitle')}
                maxLength={200}
              />
              <ImageField
                label={t('common.ogImage')}
                value={form.watch('seoDefaults.ogImageId')}
                onChange={(value) => form.setValue('seoDefaults.ogImageId', value)}
              />
              <LocalizedField
                control={form.control}
                name="seoDefaults.description"
                label={t('common.seoDescription')}
                multiline
                rows={3}
              />
            </CardBody>
          </Card>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit" size="sm" loading={updateSettings.isPending}>
            <Save aria-hidden className="size-4" />
            {t('common.save')}
          </Button>
        </div>
      </form>
    </EditingLanguageProvider>
  );
}
