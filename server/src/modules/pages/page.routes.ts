import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../common/middleware/validate';
import { localeSchema } from '../projects/project.validation';
import {
  pageKeyParamSchema,
  pageSectionParamsSchema,
  pageStatusSchema,
  sectionVisibilitySchema,
  sectionsOrderSchema,
  updatePageSchema,
} from './page.validation';
import * as pageController from './page.controller';

const publicPageQuerySchema = z.object({ locale: localeSchema });

/** Public: one published page, visible sections only, one locale. */
export const publicPageRouter: Router = Router();

publicPageRouter.get(
  '/:key',
  validate(publicPageQuerySchema, 'query'),
  validate(pageKeyParamSchema, 'params'),
  pageController.getPublic,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminPageRouter: Router = Router();

adminPageRouter.get(
  '/:key',
  validate(pageKeyParamSchema, 'params'),
  pageController.getAdmin,
);
adminPageRouter.patch(
  '/:key/sections/order',
  validate(pageKeyParamSchema, 'params'),
  validate(sectionsOrderSchema),
  pageController.setOrder,
);
adminPageRouter.patch(
  '/:key/sections/:sectionKey/visibility',
  validate(pageSectionParamsSchema, 'params'),
  validate(sectionVisibilitySchema),
  pageController.setVisibility,
);
adminPageRouter.patch(
  '/:key/status',
  validate(pageKeyParamSchema, 'params'),
  validate(pageStatusSchema),
  pageController.setStatus,
);
adminPageRouter.patch(
  '/:key',
  validate(pageKeyParamSchema, 'params'),
  validate(updatePageSchema),
  pageController.update,
);
