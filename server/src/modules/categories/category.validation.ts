import { z } from 'zod';
import { DEFAULT_LIMIT, MAX_LIMIT } from '../../common/utils/pagination';
import { objectIdSchema } from '../../common/validation/objectId';

const localizedString = z.object({
  ar: z.string().trim().min(1, 'Arabic text is required').max(200),
  en: z.string().trim().min(1, 'English text is required').max(200),
});

const localizedText = z.object({
  ar: z.string().trim().max(4000).default(''),
  en: z.string().trim().max(4000).default(''),
});

export { objectIdSchema };

export const localeSchema = z.enum(['ar', 'en']).default('ar');

export const listCategoriesQuerySchema = z.object({
  locale: localeSchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const adminListCategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  search: z.string().trim().max(120).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export const createCategorySchema = z.object({
  name: localizedString,
  slug: z.string().trim().max(140).optional(),
  description: localizedText.optional(),
  imageId: objectIdSchema.nullable().optional(),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const setCategoryActiveSchema = z.object({
  isActive: z.boolean(),
});

export const reorderSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, order: z.coerce.number().int().min(0) }))
    .min(1, 'Provide at least one item')
    .max(200),
});

export type CreateCategoryBody = z.infer<typeof createCategorySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>;
export type ReorderBody = z.infer<typeof reorderSchema>;
