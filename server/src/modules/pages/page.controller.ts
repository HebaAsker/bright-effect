import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as pageService from './page.service';
import type { UpdatePageBody } from './page.validation';
import type { PageKey, SectionKey } from './page.model';
import type { PublishStatus } from '../projects/project.model';

export const getPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en' };
    const page = await pageService.getPublicPage(request.params.key as PageKey, query.locale);
    response.status(200).json(success(page));
  } catch (error) {
    next(error);
  }
};

export const getAdmin: RequestHandler = async (request, response, next) => {
  try {
    response
      .status(200)
      .json(success(await pageService.getAdminPage(request.params.key as PageKey)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const page = await pageService.updatePage(
      request.params.key as PageKey,
      request.body as UpdatePageBody,
    );
    response.status(200).json(success(page));
  } catch (error) {
    next(error);
  }
};

export const setOrder: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { keys: SectionKey[] };
    const page = await pageService.setSectionsOrder(request.params.key as PageKey, body.keys);
    response.status(200).json(success(page));
  } catch (error) {
    next(error);
  }
};

export const setVisibility: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { isVisible: boolean };
    const page = await pageService.setSectionVisibility(
      request.params.key as PageKey,
      request.params.sectionKey as SectionKey,
      body.isVisible,
    );
    response.status(200).json(success(page));
  } catch (error) {
    next(error);
  }
};

export const setStatus: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { status: PublishStatus };
    const page = await pageService.setPageStatus(request.params.key as PageKey, body.status);
    response.status(200).json(success(page));
  } catch (error) {
    next(error);
  }
};
