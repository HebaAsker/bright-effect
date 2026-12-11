import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import {
  localizedRichTextInput,
  localizedStringInput,
  localizedTextInput,
  optionalLocalizedStringInput,
  seoInput,
} from '../../common/validation/localized';

export const localeSchema = z.enum(['ar', 'en']).default('ar');

const dateOnly = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD format')
  .nullable();

const externalUrl = z.string().trim().url('Enter a full URL').max(500).nullable();

export const listProjectsQuerySchema = z.object({
  locale: localeSchema,
  category: z.string().trim().max(140).optional(),
  service: z.string().trim().max(140).optional(),
  featured: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
  sort: z.enum(['-publishedAt', 'order', 'title']).default('-publishedAt'),
});

export const adminListProjectsQuerySchema = z.object({
  locale: localeSchema,
  status: z.enum(['draft', 'published']).optional(),
  category: objectIdSchema.optional(),
  service: objectIdSchema.optional(),
  featured: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
  sort: z.enum(['-publishedAt', 'order', 'title', '-createdAt']).default('-createdAt'),
});

export const createProjectSchema = z.object({
  title: localizedStringInput,
  slug: z.string().trim().max(140).optional(),
  excerpt: localizedTextInput,
  description: localizedRichTextInput,
  clientId: objectIdSchema.nullable().optional(),
  clientName: optionalLocalizedStringInput.optional(),
  categoryIds: z.array(objectIdSchema).min(1, 'Choose at least one category').max(20),
  serviceIds: z.array(objectIdSchema).max(20).default([]),
  coverImageId: objectIdSchema,
  galleryIds: z.array(objectIdSchema).max(60).default([]),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published']).default('draft'),
  completedAt: dateOnly.optional(),
  externalUrl: externalUrl.optional(),
  order: z.coerce.number().int().min(0).default(0),
  seo: seoInput.optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const setProjectStatusSchema = z.object({ status: z.enum(['draft', 'published']) });
export const setProjectFeaturedSchema = z.object({ featured: z.boolean() });
export const setProjectGallerySchema = z.object({ mediaIds: z.array(objectIdSchema).max(60) });

export const projectReorderSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, order: z.coerce.number().int().min(0) }))
    .min(1, 'Provide at least one item')
    .max(200),
});

export const projectIdParamSchema = z.object({ id: objectIdSchema });
export const projectSlugParamSchema = z.object({ slug: z.string().trim().min(1).max(140) });

export type CreateProjectBody = z.infer<typeof createProjectSchema>;
export type UpdateProjectBody = z.infer<typeof updateProjectSchema>;
export type ProjectReorderBody = z.infer<typeof projectReorderSchema>;
