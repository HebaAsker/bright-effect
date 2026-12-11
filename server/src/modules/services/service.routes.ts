import { Router } from 'express';
import { validate } from '../../common/middleware/validate';
import {
  adminListServicesQuerySchema,
  createServiceSchema,
  listServicesQuerySchema,
  serviceIdParamSchema,
  serviceReorderSchema,
  serviceSlugParamSchema,
  setGallerySchema,
  setServiceActiveSchema,
  updateServiceSchema,
} from './service.validation';
import * as serviceController from './service.controller';

/** Public: active services only, translated for one locale. */
export const publicServiceRouter: Router = Router();

publicServiceRouter.get(
  '/',
  validate(listServicesQuerySchema, 'query'),
  serviceController.listPublic,
);
publicServiceRouter.get(
  '/:slug',
  validate(listServicesQuerySchema.pick({ locale: true }), 'query'),
  validate(serviceSlugParamSchema, 'params'),
  serviceController.getPublicBySlug,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminServiceRouter: Router = Router();

adminServiceRouter.get(
  '/',
  validate(adminListServicesQuerySchema, 'query'),
  serviceController.listAdmin,
);
adminServiceRouter.post('/', validate(createServiceSchema), serviceController.create);
adminServiceRouter.patch('/reorder', validate(serviceReorderSchema), serviceController.reorder);
adminServiceRouter.get(
  '/:id',
  validate(serviceIdParamSchema, 'params'),
  serviceController.getOne,
);
adminServiceRouter.patch(
  '/:id/active',
  validate(serviceIdParamSchema, 'params'),
  validate(setServiceActiveSchema),
  serviceController.setActive,
);
adminServiceRouter.patch(
  '/:id/gallery',
  validate(serviceIdParamSchema, 'params'),
  validate(setGallerySchema),
  serviceController.setGallery,
);
adminServiceRouter.patch(
  '/:id',
  validate(serviceIdParamSchema, 'params'),
  validate(updateServiceSchema),
  serviceController.update,
);
adminServiceRouter.delete(
  '/:id',
  validate(serviceIdParamSchema, 'params'),
  serviceController.remove,
);
