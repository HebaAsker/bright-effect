import { z } from 'zod';
import type { TFunction } from 'i18next';

export function createServiceSchema(t: TFunction) {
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

  return z.object({
    title: pair(200),
    slug: z.string().trim().max(140, t('validation.maxLength', { max: 140 })),
    shortDescription: pair(4000),
    description: pair(60000),
    categoryId: z.string().min(1, t('validation.categoryRequired')),
    coverImageId: z.string().min(1, t('validation.coverImageRequired')),
    galleryIds: z.array(z.string()),
    relatedProjectIds: z.array(z.string()),
    order: z.number().int().min(0, t('validation.positiveNumber')),
    isActive: z.boolean(),
    seo: z.object({
      title: optionalPair(200),
      description: optionalPair(4000),
      ogImageId: z.string().nullable(),
    }),
  });
}

export type ServiceFormValues = z.infer<ReturnType<typeof createServiceSchema>>;
