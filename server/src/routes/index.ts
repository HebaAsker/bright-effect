import { Router } from 'express';
import { healthRouter } from '../modules/health/health.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { serveLocalMediaFile } from '../modules/media/media.controller';
import { publicCategoryRouter } from '../modules/categories/category.routes';
import { publicServiceRouter } from '../modules/services/service.routes';
import { publicProjectRouter } from '../modules/projects/project.routes';
import { publicSettingsRouter } from '../modules/settings/settings.routes';
import { publicInquiryRouter } from '../modules/inquiries/inquiry.routes';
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

apiRouter.use('/admin', adminRouter);
