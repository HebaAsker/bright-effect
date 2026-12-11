import { Router } from 'express';
import { validate } from '../../common/middleware/validate';
import {
  adminListCategoriesQuerySchema,
  createCategorySchema,
  listCategoriesQuerySchema,
  objectIdSchema,
  reorderSchema,
  setCategoryActiveSchema,
  updateCategorySchema,
} from './category.validation';
import { z } from 'zod';
import * as categoryController from './category.controller';

const idParamSchema = z.object({ id: objectIdSchema });

/** Public: active categories only, translated for one locale. */
export const publicCategoryRouter: Router = Router();

publicCategoryRouter.get(
  '/',
  validate(listCategoriesQuerySchema, 'query'),
  categoryController.listPublic,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminCategoryRouter: Router = Router();

adminCategoryRouter.get(
  '/',
  validate(adminListCategoriesQuerySchema, 'query'),
  categoryController.listAdmin,
);
adminCategoryRouter.post('/', validate(createCategorySchema), categoryController.create);
adminCategoryRouter.patch('/reorder', validate(reorderSchema), categoryController.reorder);
adminCategoryRouter.patch(
  '/:id/active',
  validate(idParamSchema, 'params'),
  validate(setCategoryActiveSchema),
  categoryController.setActive,
);
adminCategoryRouter.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateCategorySchema),
  categoryController.update,
);
adminCategoryRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  categoryController.remove,
);
