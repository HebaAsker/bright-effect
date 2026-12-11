import { z } from 'zod';
import { DEFAULT_LIMIT, MAX_LIMIT } from '../../common/utils/pagination';
import { objectIdSchema } from '../../common/validation/objectId';

export const listMediaQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  search: z.string().trim().max(120).optional(),
  folder: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(60).optional(),
});

export const uploadMediaBodySchema = z.object({
  folder: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9/_-]*$/i, 'Use letters, numbers, dashes and slashes only')
    .default('general'),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (value === undefined) return [];
      const list = Array.isArray(value) ? value : value.split(',');
      return list.map((tag) => tag.trim()).filter(Boolean).slice(0, 20);
    }),
});

const localizedString = z.object({
  ar: z.string().trim().max(200).default(''),
  en: z.string().trim().max(200).default(''),
});

const localizedText = z.object({
  ar: z.string().trim().max(4000).default(''),
  en: z.string().trim().max(4000).default(''),
});

export const updateMediaSchema = z
  .object({
    alt: localizedString.optional(),
    caption: localizedText.optional(),
    tags: z.array(z.string().trim().max(60)).max(20).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const mediaIdParamSchema = z.object({ id: objectIdSchema });

export type UpdateMediaBody = z.infer<typeof updateMediaSchema>;
export type UploadMediaBody = z.infer<typeof uploadMediaBodySchema>;
