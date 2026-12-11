import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import {
  localizedStringInput,
  localizedTextInput,
  optionalLocalizedStringInput,
} from '../../common/validation/localized';

export const createTestimonialSchema = z.object({
  authorName: localizedStringInput,
  authorTitle: optionalLocalizedStringInput.optional(),
  content: localizedTextInput,
  avatarId: objectIdSchema.nullable().optional(),
  rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  isPublished: z.boolean().default(false),
  order: z.coerce.number().int().min(0).default(0),
});

export const updateTestimonialSchema = createTestimonialSchema.partial();
export const setTestimonialPublishedSchema = z.object({ isPublished: z.boolean() });
export const testimonialReorderSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, order: z.coerce.number().int().min(0) }))
    .min(1)
    .max(200),
});
export const testimonialIdParamSchema = z.object({ id: objectIdSchema });
export const adminListTestimonialsQuerySchema = z.object({
  isPublished: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});

export type CreateTestimonialBody = z.infer<typeof createTestimonialSchema>;
export type UpdateTestimonialBody = z.infer<typeof updateTestimonialSchema>;
