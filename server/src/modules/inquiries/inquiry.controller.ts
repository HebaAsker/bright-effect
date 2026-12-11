import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as inquiryService from './inquiry.service';
import type { SubmitInquiryBody } from './inquiry.validation';
import type { InquiryStatus } from './inquiry.model';

export const submit: RequestHandler = async (request, response, next) => {
  try {
    const result = await inquiryService.submitInquiry(request.body as SubmitInquiryBody, {
      ip: request.ip,
      userAgent: request.get('user-agent') ?? undefined,
    });
    response.status(201).json(success(result));
  } catch (error) {
    next(error);
  }
};

export const list: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      page: number;
      limit: number;
      status?: InquiryStatus;
      service?: string;
      search?: string;
      from?: string;
      to?: string;
      sort: '-createdAt' | 'createdAt';
    };
    const result = await inquiryService.listInquiries(query);
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const getOne: RequestHandler = async (request, response, next) => {
  try {
    response.status(200).json(success(await inquiryService.getInquiry(request.params.id as string)));
  } catch (error) {
    next(error);
  }
};

export const setStatus: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { status: InquiryStatus };
    response
      .status(200)
      .json(success(await inquiryService.setInquiryStatus(request.params.id as string, body.status)));
  } catch (error) {
    next(error);
  }
};

export const addNote: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { body: string };
    const authorId = request.user?.id;
    if (!authorId) throw new Error('An authenticated administrator is required to add a note');
    response
      .status(201)
      .json(
        success(await inquiryService.addInquiryNote(request.params.id as string, body.body, authorId)),
      );
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await inquiryService.deleteInquiry(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
