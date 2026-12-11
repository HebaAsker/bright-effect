import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';
import type { UserRole } from '../../modules/users/user.model';

/** Role gate. There is one administrator today; the check is written for more. */
export function authorize(...roles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) {
      next(new AppError('UNAUTHENTICATED', 'Sign in to continue'));
      return;
    }

    if (!roles.includes(request.user.role)) {
      next(new AppError('FORBIDDEN', 'This account does not have access to this resource'));
      return;
    }

    next();
  };
}
