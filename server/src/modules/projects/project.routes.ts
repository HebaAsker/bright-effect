import { Router } from 'express';
import { validate } from '../../common/middleware/validate';
import {
  adminListProjectsQuerySchema,
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  projectReorderSchema,
  projectSlugParamSchema,
  setProjectFeaturedSchema,
  setProjectGallerySchema,
  setProjectStatusSchema,
  updateProjectSchema,
} from './project.validation';
import * as projectController from './project.controller';

/** Public: published projects only. */
export const publicProjectRouter: Router = Router();

publicProjectRouter.get(
  '/',
  validate(listProjectsQuerySchema, 'query'),
  projectController.listPublic,
);
publicProjectRouter.get(
  '/:slug',
  validate(listProjectsQuerySchema.pick({ locale: true }), 'query'),
  validate(projectSlugParamSchema, 'params'),
  projectController.getPublicBySlug,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminProjectRouter: Router = Router();

adminProjectRouter.get(
  '/',
  validate(adminListProjectsQuerySchema, 'query'),
  projectController.listAdmin,
);
adminProjectRouter.post('/', validate(createProjectSchema), projectController.create);
adminProjectRouter.patch('/reorder', validate(projectReorderSchema), projectController.reorder);
adminProjectRouter.get(
  '/:id',
  validate(projectIdParamSchema, 'params'),
  projectController.getOne,
);
adminProjectRouter.patch(
  '/:id/status',
  validate(projectIdParamSchema, 'params'),
  validate(setProjectStatusSchema),
  projectController.setStatus,
);
adminProjectRouter.patch(
  '/:id/featured',
  validate(projectIdParamSchema, 'params'),
  validate(setProjectFeaturedSchema),
  projectController.setFeatured,
);
adminProjectRouter.patch(
  '/:id/gallery',
  validate(projectIdParamSchema, 'params'),
  validate(setProjectGallerySchema),
  projectController.setGallery,
);
adminProjectRouter.patch(
  '/:id',
  validate(projectIdParamSchema, 'params'),
  validate(updateProjectSchema),
  projectController.update,
);
adminProjectRouter.delete(
  '/:id',
  validate(projectIdParamSchema, 'params'),
  projectController.remove,
);
