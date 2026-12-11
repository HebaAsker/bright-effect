import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as testimonialService from './testimonial.service';
import type {
  CreateTestimonialBody,
  UpdateTestimonialBody,
} from './testimonial.validation';

export const listPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en'; page: number; limit: number };
    const result = await testimonialService.listPublishedTestimonials(
      query.locale,
      query.page,
      query.limit,
    );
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
      isPublished?: 'true' | 'false';
    };
    const result = await testimonialService.listAdminTestimonials({
      page: query.page,
      limit: query.limit,
      isPublished: query.isPublished === undefined ? undefined : query.isPublished === 'true',
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    const testimonial = await testimonialService.createTestimonial(
      request.body as CreateTestimonialBody,
    );
    response.status(201).json(success(testimonialService.toAdminTestimonial(testimonial)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const testimonial = await testimonialService.updateTestimonial(
      request.params.id as string,
      request.body as UpdateTestimonialBody,
    );
    response.status(200).json(success(testimonialService.toAdminTestimonial(testimonial)));
  } catch (error) {
    next(error);
  }
};

export const setPublished: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { isPublished: boolean };
    const testimonial = await testimonialService.setTestimonialPublished(
      request.params.id as string,
      body.isPublished,
    );
    response.status(200).json(success(testimonialService.toAdminTestimonial(testimonial)));
  } catch (error) {
    next(error);
  }
};

export const reorder: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { items: Array<{ id: string; order: number }> };
    await testimonialService.reorderTestimonials(body.items);
    response.status(200).json(success({ reordered: true }));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await testimonialService.deleteTestimonial(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
