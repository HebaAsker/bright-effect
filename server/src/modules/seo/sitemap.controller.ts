import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as sitemapService from './sitemap.service';

export const getEntries: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json(success(await sitemapService.getSitemapEntries()));
  } catch (error) {
    next(error);
  }
};
