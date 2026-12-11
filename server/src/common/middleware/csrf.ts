import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';
import { CSRF_COOKIE } from '../utils/cookies';
import { safeCompare } from '../../modules/auth/token.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double submit check: the cookie and the header must match. Combined with
 * SameSite=Lax cookies this blocks a cross-site page from driving a write,
 * because it can neither read the cookie nor set the header.
 */
export const requireCsrf: RequestHandler = (request, _response, next) => {
  if (SAFE_METHODS.has(request.method)) {
    next();
    return;
  }

  const cookieToken = request.cookies?.[CSRF_COOKIE] as string | undefined;
  const headerToken = request.header('x-csrf-token');

  if (!cookieToken || !headerToken || !safeCompare(cookieToken, headerToken)) {
    next(new AppError('CSRF_INVALID', 'This request could not be verified, please reload the page'));
    return;
  }

  next();
};
