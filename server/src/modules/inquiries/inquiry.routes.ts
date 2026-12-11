import { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { validate } from '../../common/middleware/validate';
import {
  addInquiryNoteSchema,
  adminListInquiriesQuerySchema,
  inquiryIdParamSchema,
  setInquiryStatusSchema,
  submitInquirySchema,
} from './inquiry.validation';
import * as inquiryController from './inquiry.controller';

/** Public: the only write the site performs, limited to five per hour per IP. */
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (request) => ipKeyGenerator(request.ip ?? ''),
  handler: (request, response) => {
    response.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many messages from this connection. Try again later.',
        requestId: request.id,
      },
    });
  },
});

export const publicInquiryRouter: Router = Router();

publicInquiryRouter.post(
  '/',
  submitLimiter,
  validate(submitInquirySchema),
  inquiryController.submit,
);

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminInquiryRouter: Router = Router();

adminInquiryRouter.get('/', validate(adminListInquiriesQuerySchema, 'query'), inquiryController.list);
adminInquiryRouter.get(
  '/:id',
  validate(inquiryIdParamSchema, 'params'),
  inquiryController.getOne,
);
adminInquiryRouter.patch(
  '/:id/status',
  validate(inquiryIdParamSchema, 'params'),
  validate(setInquiryStatusSchema),
  inquiryController.setStatus,
);
adminInquiryRouter.post(
  '/:id/notes',
  validate(inquiryIdParamSchema, 'params'),
  validate(addInquiryNoteSchema),
  inquiryController.addNote,
);
adminInquiryRouter.delete(
  '/:id',
  validate(inquiryIdParamSchema, 'params'),
  inquiryController.remove,
);
