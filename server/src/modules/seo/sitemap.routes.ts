import { Router } from 'express';
import * as sitemapController from './sitemap.controller';

/** Public and cacheable: no auth, only published slugs and dates. */
export const publicSitemapRouter: Router = Router();

publicSitemapRouter.get('/', sitemapController.getEntries);
