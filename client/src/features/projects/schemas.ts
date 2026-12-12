import { z } from 'zod';
import type { TFunction } from 'i18next';

const pair = (t: TFunction, max: number) =>
  z.object({
    ar: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(max, t('validation.maxLength', { max })),
    en: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(max, t('validation.maxLength', { max })),
  });

const optionalPair = (t: TFunction, max: number) =>
  z.object({
    ar: z.string().trim().max(max, t('validation.maxLength', { max })),
    en: z.string().trim().max(max, t('validation.maxLength', { max })),
  });

const dateOnly = (t: TFunction) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), t('validation.dateFormat'));

const optionalUrl = (t: TFunction) =>
  z
    .string()
    .trim()
    .max(500, t('validation.maxLength', { max: 500 }))
    .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), t('validation.url'));

/**
 * Mirrors createProjectSchema on the server: same required fields, same limits,
 * same both-languages rule, so a request is rarely rejected after this passes.
 */
export function createProjectSchema(t: TFunction) {
  return z.object({
    title: pair(t, 200),
    slug: z.string().trim().max(140, t('validation.maxLength', { max: 140 })),
    excerpt: pair(t, 4000),
    description: pair(t, 60000),
    clientId: z.string().nullable(),
    clientName: optionalPair(t, 200),
    categoryIds: z.array(z.string()).min(1, t('validation.atLeastOneCategory')),
    serviceIds: z.array(z.string()),
    coverImageId: z.string().min(1, t('validation.coverImageRequired')),
    galleryIds: z.array(z.string()),
    featured: z.boolean(),
    status: z.enum(['draft', 'published']),
    completedAt: dateOnly(t),
    externalUrl: optionalUrl(t),
    order: z.number().int().min(0, t('validation.positiveNumber')),
    seo: z.object({
      title: optionalPair(t, 200),
      description: optionalPair(t, 4000),
      ogImageId: z.string().nullable(),
    }),
  });
}

export type ProjectFormValues = z.infer<ReturnType<typeof createProjectSchema>>;
