import { Router } from 'express';
import * as dashboardController from './dashboard.controller';

/** Mounted by the admin router, which applies authentication and CSRF. */
export const adminDashboardRouter: Router = Router();

adminDashboardRouter.get('/stats', dashboardController.getStats);
