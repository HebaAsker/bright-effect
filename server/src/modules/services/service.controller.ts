import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import { toAdminService } from './service.mapper';
import * as serviceService from './service.service';
import type {
  CreateServiceBody,
  ServiceReorderBody,
  UpdateServiceBody,
} from './service.validation';

export const listPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      locale: 'ar' | 'en';
      category?: string;
      search?: string;
      page: number;
      limit: number;
      sort: 'order' | '-createdAt' | 'title';
    };
    const result = await serviceService.listPublicServices({
      locale: query.locale,
      categorySlug: query.category,
      search: query.search,
      page: query.page,
      limit: query.limit,
      sort: query.sort,
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const getPublicBySlug: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en' };
    const service = await serviceService.getPublicServiceBySlug(
      request.params.slug as string,
      query.locale,
    );
    response.status(200).json(success(service));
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
      category?: string;
      isActive?: 'true' | 'false';
      sort: 'order' | '-createdAt' | 'title';
    };
    const result = await serviceService.listAdminServices({
      page: query.page,
      limit: query.limit,
      search: query.search,
      category: query.category,
      isActive: query.isActive === undefined ? undefined : query.isActive === 'true',
      sort: query.sort,
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const getOne: RequestHandler = async (request, response, next) => {
  try {
    const service = await serviceService.getServiceById(request.params.id as string);
    response.status(200).json(success(toAdminService(service)));
  } catch (error) {
    next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    const service = await serviceService.createService(request.body as CreateServiceBody);
    response.status(201).json(success(toAdminService(service)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const service = await serviceService.updateService(
      request.params.id as string,
      request.body as UpdateServiceBody,
    );
    response.status(200).json(success(toAdminService(service)));
  } catch (error) {
    next(error);
  }
};

export const setActive: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { isActive: boolean };
    const service = await serviceService.setServiceActive(
      request.params.id as string,
      body.isActive,
    );
    response.status(200).json(success(toAdminService(service)));
  } catch (error) {
    next(error);
  }
};

export const setGallery: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { mediaIds: string[] };
    const service = await serviceService.setServiceGallery(
      request.params.id as string,
      body.mediaIds,
    );
    response.status(200).json(success(toAdminService(service)));
  } catch (error) {
    next(error);
  }
};

export const reorder: RequestHandler = async (request, response, next) => {
  try {
    await serviceService.reorderServices(request.body as ServiceReorderBody);
    response.status(200).json(success({ reordered: true }));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await serviceService.deleteService(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
