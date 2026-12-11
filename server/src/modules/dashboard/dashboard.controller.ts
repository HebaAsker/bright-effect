import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as dashboardService from './dashboard.service';

export const getStats: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json(success(await dashboardService.getDashboardStats()));
  } catch (error) {
    next(error);
  }
};
