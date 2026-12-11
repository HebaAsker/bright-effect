import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../common/middleware/validate';
import { localeSchema } from '../projects/project.validation';
import {
  adminListClientsQuerySchema,
  clientIdParamSchema,
  clientReorderSchema,
  createClientSchema,
  setClientActiveSchema,
  updateClientSchema,
} from './client.validation';
import * as clientController from './client.controller';

const publicListQuerySchema = z.object({
  locale: localeSchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});

export const publicClientRouter: Router = Router();

publicClientRouter.get('/', validate(publicListQuerySchema, 'query'), clientController.listPublic);

export const adminClientRouter: Router = Router();

adminClientRouter.get(
  '/',
  validate(adminListClientsQuerySchema, 'query'),
  clientController.listAdmin,
);
adminClientRouter.post('/', validate(createClientSchema), clientController.create);
adminClientRouter.patch('/reorder', validate(clientReorderSchema), clientController.reorder);
adminClientRouter.patch(
  '/:id/active',
  validate(clientIdParamSchema, 'params'),
  validate(setClientActiveSchema),
  clientController.setActive,
);
adminClientRouter.patch(
  '/:id',
  validate(clientIdParamSchema, 'params'),
  validate(updateClientSchema),
  clientController.update,
);
adminClientRouter.delete(
  '/:id',
  validate(clientIdParamSchema, 'params'),
  clientController.remove,
);
