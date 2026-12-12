import { z } from 'zod';
import type { TFunction } from 'i18next';

export function createCategorySchema(t: TFunction) {
  const pair = (max: number) =>
    z.object({
      ar: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
      en: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
    });

  return z.object({
    name: pair(200),
    slug: z.string().trim().max(140, t('validation.maxLength', { max: 140 })),
    description: z.object({
      ar: z.string().trim().max(4000, t('validation.maxLength', { max: 4000 })),
      en: z.string().trim().max(4000, t('validation.maxLength', { max: 4000 })),
    }),
    imageId: z.string().nullable(),
    order: z.number().int().min(0, t('validation.positiveNumber')),
    isActive: z.boolean(),
  });
}

export type CategoryFormValues = z.infer<ReturnType<typeof createCategorySchema>>;
