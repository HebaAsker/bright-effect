import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as settingsService from './settings.service';
import type { UpdateSettingsBody } from './settings.validation';

export const getPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en' };
    response.status(200).json(success(await settingsService.getPublicSettings(query.locale)));
  } catch (error) {
    next(error);
  }
};

export const getAdmin: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json(success(await settingsService.getAdminSettings()));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const settings = await settingsService.updateSettings(request.body as UpdateSettingsBody);
    response.status(200).json(success(settings));
  } catch (error) {
    next(error);
  }
};
