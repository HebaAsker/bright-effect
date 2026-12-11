import { Router } from 'express';
import { healthRouter } from '../modules/health/health.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { serveLocalMediaFile } from '../modules/media/media.controller';
import { publicCategoryRouter } from '../modules/categories/category.routes';
import { publicServiceRouter } from '../modules/services/service.routes';
import { publicProjectRouter } from '../modules/projects/project.routes';
import { publicSettingsRouter } from '../modules/settings/settings.routes';
import { publicInquiryRouter } from '../modules/inquiries/inquiry.routes';
import { publicTestimonialRouter } from '../modules/testimonials/testimonial.routes';
import { publicClientRouter } from '../modules/clients/client.routes';
import { publicPageRouter } from '../modules/pages/page.routes';
import { publicSitemapRouter } from '../modules/seo/sitemap.routes';
import { adminRouter } from './admin.routes';

/**
 * Public API surface, version 1. Feature routers are mounted here as the
 * modules in Phase 4 are built.
 */
export const apiRouter: Router = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);

// Files written by the development storage provider. With Cloudinary this route
// simply answers 404, because nothing is stored locally.
apiRouter.get(/^\/media\/file\/(.+)$/, serveLocalMediaFile);

apiRouter.use('/categories', publicCategoryRouter);
apiRouter.use('/services', publicServiceRouter);
apiRouter.use('/projects', publicProjectRouter);
apiRouter.use('/settings/public', publicSettingsRouter);
apiRouter.use('/inquiries', publicInquiryRouter);
apiRouter.use('/testimonials', publicTestimonialRouter);
apiRouter.use('/clients', publicClientRouter);
apiRouter.use('/content', publicPageRouter);
apiRouter.use('/sitemap-entries', publicSitemapRouter);

apiRouter.use('/admin', adminRouter);
