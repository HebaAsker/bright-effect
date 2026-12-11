import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../common/middleware/validate';
import { localeSchema } from '../projects/project.validation';
import {
  adminListTestimonialsQuerySchema,
  createTestimonialSchema,
  setTestimonialPublishedSchema,
  testimonialIdParamSchema,
  testimonialReorderSchema,
  updateTestimonialSchema,
} from './testimonial.validation';
import * as testimonialController from './testimonial.controller';

const publicListQuerySchema = z.object({
  locale: localeSchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});

export const publicTestimonialRouter: Router = Router();

publicTestimonialRouter.get(
  '/',
  validate(publicListQuerySchema, 'query'),
  testimonialController.listPublic,
);

export const adminTestimonialRouter: Router = Router();

adminTestimonialRouter.get(
  '/',
  validate(adminListTestimonialsQuerySchema, 'query'),
  testimonialController.listAdmin,
);
adminTestimonialRouter.post('/', validate(createTestimonialSchema), testimonialController.create);
adminTestimonialRouter.patch(
  '/reorder',
  validate(testimonialReorderSchema),
  testimonialController.reorder,
);
adminTestimonialRouter.patch(
  '/:id/published',
  validate(testimonialIdParamSchema, 'params'),
  validate(setTestimonialPublishedSchema),
  testimonialController.setPublished,
);
adminTestimonialRouter.patch(
  '/:id',
  validate(testimonialIdParamSchema, 'params'),
  validate(updateTestimonialSchema),
  testimonialController.update,
);
adminTestimonialRouter.delete(
  '/:id',
  validate(testimonialIdParamSchema, 'params'),
  testimonialController.remove,
);
