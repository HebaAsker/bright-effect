import { Router } from 'express';
import { authenticate } from '../common/middleware/authenticate';
import { authorize } from '../common/middleware/authorize';
import { requireCsrf } from '../common/middleware/csrf';
import { adminMediaRouter } from '../modules/media/media.routes';
import { adminCategoryRouter } from '../modules/categories/category.routes';
import { adminServiceRouter } from '../modules/services/service.routes';
import { adminProjectRouter } from '../modules/projects/project.routes';
import { adminSettingsRouter } from '../modules/settings/settings.routes';
import { adminInquiryRouter } from '../modules/inquiries/inquiry.routes';
import { adminTestimonialRouter } from '../modules/testimonials/testimonial.routes';
import { adminClientRouter } from '../modules/clients/client.routes';
import { adminDashboardRouter } from '../modules/dashboard/dashboard.routes';
import { adminPageRouter } from '../modules/pages/page.routes';

/**
 * Everything under /api/v1/admin. Authentication, the role gate and the CSRF
 * check are applied once here, so no admin router can be mounted without them.
 */
export const adminRouter: Router = Router();

adminRouter.use(authenticate, authorize('admin'), requireCsrf);

adminRouter.use('/media', adminMediaRouter);
adminRouter.use('/categories', adminCategoryRouter);
adminRouter.use('/services', adminServiceRouter);
adminRouter.use('/projects', adminProjectRouter);
adminRouter.use('/settings', adminSettingsRouter);
adminRouter.use('/inquiries', adminInquiryRouter);
adminRouter.use('/testimonials', adminTestimonialRouter);
adminRouter.use('/clients', adminClientRouter);
adminRouter.use('/dashboard', adminDashboardRouter);
adminRouter.use('/content', adminPageRouter);
