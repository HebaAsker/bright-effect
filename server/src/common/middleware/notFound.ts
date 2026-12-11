import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';

export const notFound: RequestHandler = (request, _response, next) => {
  next(AppError.notFound(`No route matches ${request.method} ${request.originalUrl}`));
};
