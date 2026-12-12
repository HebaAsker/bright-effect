import { z } from 'zod';
import type { TFunction } from 'i18next';
import { sectionKeys } from './api';

/**
 * The server accepts empty strings for optional bilingual fields and enforces
 * the both-languages rule at publish time, so the form checks limits and shape
 * here and lets the publish response report missing translations.
 */
export function createPageSchema(t: TFunction) {
  const pair = (max: number) =>
    z.object({
      ar: z.string().trim().max(max, t('validation.maxLength', { max })),
      en: z.string().trim().max(max, t('validation.maxLength', { max })),
    });

  const requiredPair = (max: number) =>
    z.object({
      ar: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
      en: z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max })),
    });

  const sectionSchema = z.object({
    key: z.enum(sectionKeys),
    isVisible: z.boolean(),
    order: z.number().int().min(0),
    title: pair(200),
    subtitle: pair(4000),
    body: pair(4000),
    backgroundImageId: z.string().nullable(),
    imageIds: z.array(z.string()),
    videoUrl: z
      .string()
      .trim()
      .max(500, t('validation.maxLength', { max: 500 }))
      .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), t('validation.url')),
    ctaLabel: pair(200),
    ctaUrl: z.string().trim().max(500, t('validation.maxLength', { max: 500 })),
    items: z
      .array(
        z.object({
          title: requiredPair(200),
          description: requiredPair(4000),
          iconId: z.string().nullable(),
          order: z.number().int().min(0),
        }),
      )
      .max(20, t('validation.maxItems', { max: 20 })),
    statistics: z
      .array(
        z.object({
          label: requiredPair(200),
          value: z
            .string()
            .trim()
            .min(1, t('validation.required'))
            .max(20, t('validation.maxLength', { max: 20 })),
          order: z.number().int().min(0),
          isVisible: z.boolean(),
        }),
      )
      .max(12, t('validation.maxItems', { max: 12 })),
  });

  const valueSchema = z.object({
    title: requiredPair(200),
    description: requiredPair(4000),
    order: z.number().int().min(0),
  });

  return z.object({
    sections: z.array(sectionSchema),
    introduction: pair(4000),
    story: pair(4000),
    mission: pair(4000),
    vision: pair(4000),
    values: z.array(valueSchema).max(20, t('validation.maxItems', { max: 20 })),
    strengths: z.array(valueSchema).max(20, t('validation.maxItems', { max: 20 })),
    teamMembers: z
      .array(
        z.object({
          name: requiredPair(200),
          role: requiredPair(200),
          photoId: z.string().nullable(),
          order: z.number().int().min(0),
          isVisible: z.boolean(),
        }),
      )
      .max(40, t('validation.maxItems', { max: 40 })),
    seo: z.object({
      title: pair(200),
      description: pair(4000),
      ogImageId: z.string().nullable(),
    }),
  });
}

export type PageFormValues = z.infer<ReturnType<typeof createPageSchema>>;
