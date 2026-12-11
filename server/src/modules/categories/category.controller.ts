import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import { toAdminCategory } from './category.mapper';
import * as categoryService from './category.service';
import type {
  CreateCategoryBody,
  ReorderBody,
  UpdateCategoryBody,
} from './category.validation';

export const listPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en'; page: number; limit: number };
    const result = await categoryService.listPublicCategories({
      locale: query.locale,
      page: query.page,
      limit: query.limit,
      includeInactive: false,
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const listAdmin: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      page: number;
      limit: number;
      search?: string;
      isActive?: 'true' | 'false';
    };
    const result = await categoryService.listAdminCategories({
      page: query.page,
      limit: query.limit,
      search: query.search,
      isActive: query.isActive === undefined ? undefined : query.isActive === 'true',
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    const category = await categoryService.createCategory(request.body as CreateCategoryBody);
    response.status(201).json(success(toAdminCategory(category)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const category = await categoryService.updateCategory(
      request.params.id as string,
      request.body as UpdateCategoryBody,
    );
    response.status(200).json(success(toAdminCategory(category)));
  } catch (error) {
    next(error);
  }
};

export const setActive: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { isActive: boolean };
    const category = await categoryService.setCategoryActive(
      request.params.id as string,
      body.isActive,
    );
    response.status(200).json(success(toAdminCategory(category)));
  } catch (error) {
    next(error);
  }
};

export const reorder: RequestHandler = async (request, response, next) => {
  try {
    await categoryService.reorderCategories(request.body as ReorderBody);
    response.status(200).json(success({ reordered: true }));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await categoryService.deleteCategory(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
