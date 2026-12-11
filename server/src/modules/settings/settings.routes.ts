import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../common/middleware/validate';
import { localeSchema } from '../projects/project.validation';
import { updateSettingsSchema } from './settings.validation';
import * as settingsController from './settings.controller';

const publicSettingsQuerySchema = z.object({ locale: localeSchema });

/** Public: visible contact details only, translated for one locale. */
export const publicSettingsRouter: Router = Router();

publicSettingsRouter.get(
  '/',
  validate(publicSettingsQuerySchema, 'query'),
  settingsController.getPublic,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminSettingsRouter: Router = Router();

adminSettingsRouter.get('/', settingsController.getAdmin);
adminSettingsRouter.patch('/', validate(updateSettingsSchema), settingsController.update);
