import { Router } from 'express';
import { validate } from '../../common/middleware/validate';
import { multipleImageUpload, singleImageUpload } from '../../common/middleware/upload';
import { listMediaQuerySchema, mediaIdParamSchema, updateMediaSchema } from './media.validation';
import * as mediaController from './media.controller';

/** Mounted by the admin router, which already applies authentication and CSRF. */
export const adminMediaRouter: Router = Router();

adminMediaRouter.get('/', validate(listMediaQuerySchema, 'query'), mediaController.list);
adminMediaRouter.post('/', singleImageUpload, mediaController.uploadOne);
adminMediaRouter.post('/bulk', multipleImageUpload, mediaController.uploadMany);
adminMediaRouter.get('/:id', validate(mediaIdParamSchema, 'params'), mediaController.getOne);
adminMediaRouter.patch(
  '/:id',
  validate(mediaIdParamSchema, 'params'),
  validate(updateMediaSchema),
  mediaController.update,
);
adminMediaRouter.delete(
  '/:id',
  validate(mediaIdParamSchema, 'params'),
  mediaController.remove,
);
