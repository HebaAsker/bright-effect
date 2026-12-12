import { z } from 'zod';
import type { TFunction } from 'i18next';
import { socialPlatforms } from './api';

export function createSettingsSchema(t: TFunction) {
  const pair = (max: number) =>
    z.object({
      ar: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
      en: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
    });

  const optionalPair = (max: number) =>
    z.object({
      ar: z.string().trim().max(max, t('validation.maxLength', { max })),
      en: z.string().trim().max(max, t('validation.maxLength', { max })),
    });

  const optionalUrl = (max: number) =>
    z
      .string()
      .trim()
      .max(max, t('validation.maxLength', { max }))
      .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), t('validation.url'));

  return z.object({
    companyName: pair(200),
    logoId: z.string().nullable(),
    logoDarkId: z.string().nullable(),
    faviconId: z.string().nullable(),
    phones: z
      .array(
        z.object({
          label: pair(200),
          number: z
            .string()
            .trim()
            .min(6, t('validation.phoneLength'))
            .max(30, t('validation.maxLength', { max: 30 })),
          isPrimary: z.boolean(),
        }),
      )
      .max(10, t('validation.maxItems', { max: 10 })),
    whatsappNumber: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || /^\+?\d{8,15}$/.test(value.replace(/[\s-]/g, '')),
        t('validation.whatsappNumber'),
      ),
    email: z
      .string()
      .trim()
      .max(160, t('validation.maxLength', { max: 160 }))
      .refine(
        (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        t('validation.email'),
      ),
    address: optionalPair(4000),
    workingHours: optionalPair(200),
    mapsUrl: optionalUrl(500),
    socialLinks: z
      .array(
        z.object({
          platform: z.enum(socialPlatforms),
          label: z.string().trim().max(60, t('validation.maxLength', { max: 60 })),
          url: z
            .string()
            .trim()
            .max(300, t('validation.maxLength', { max: 300 }))
            .refine((value) => /^https?:\/\/\S+$/i.test(value), t('validation.url')),
          isVisible: z.boolean(),
          order: z.number().int().min(0),
        }),
      )
      .max(20, t('validation.maxItems', { max: 20 })),
    seoDefaults: z.object({
      title: optionalPair(200),
      description: optionalPair(4000),
      ogImageId: z.string().nullable(),
    }),
  });
}

export type SettingsFormValues = z.infer<ReturnType<typeof createSettingsSchema>>;
