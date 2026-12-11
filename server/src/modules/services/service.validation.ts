import { z } from 'zod';
import { DEFAULT_LIMIT, MAX_LIMIT } from '../../common/utils/pagination';
import { objectIdSchema } from '../../common/validation/objectId';
import {
  localizedRichTextInput,
  localizedStringInput,
  localizedTextInput,
  seoInput,
} from '../../common/validation/localized';

export const localeSchema = z.enum(['ar', 'en']).default('ar');

export const listServicesQuerySchema = z.object({
  locale: localeSchema,
  category: z.string().trim().max(140).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(12),
  sort: z.enum(['order', '-createdAt', 'title']).default('order'),
});

export const adminListServicesQuerySchema = z.object({
  locale: localeSchema,
  category: objectIdSchema.optional(),
  search: z.string().trim().max(120).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  sort: z.enum(['order', '-createdAt', 'title']).default('order'),
});

export const createServiceSchema = z.object({
  title: localizedStringInput,
  slug: z.string().trim().max(140).optional(),
  shortDescription: localizedTextInput,
  description: localizedRichTextInput,
  categoryId: objectIdSchema,
  coverImageId: objectIdSchema,
  galleryIds: z.array(objectIdSchema).max(40).default([]),
  relatedProjectIds: z.array(objectIdSchema).max(40).default([]),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  seo: seoInput.optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export const setServiceActiveSchema = z.object({ isActive: z.boolean() });

export const setGallerySchema = z.object({
  mediaIds: z.array(objectIdSchema).max(40),
});

export const serviceReorderSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, order: z.coerce.number().int().min(0) }))
    .min(1, 'Provide at least one item')
    .max(200),
});

export const serviceIdParamSchema = z.object({ id: objectIdSchema });
export const serviceSlugParamSchema = z.object({ slug: z.string().trim().min(1).max(140) });

export type CreateServiceBody = z.infer<typeof createServiceSchema>;
export type UpdateServiceBody = z.infer<typeof updateServiceSchema>;
export type ServiceReorderBody = z.infer<typeof serviceReorderSchema>;
