import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';
import { ACCESS_COOKIE } from '../utils/cookies';
import { verifyAccessToken } from '../../modules/auth/token.service';
import { findById } from '../../modules/users/user.service';

/**
 * Verifies the access token cookie, then loads the user so a suspended account
 * or a bumped token version takes effect immediately rather than at expiry.
 */
export const authenticate: RequestHandler = async (request, _response, next) => {
  try {
    const token = request.cookies?.[ACCESS_COOKIE] as string | undefined;

    if (!token) {
      throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      throw new AppError('UNAUTHENTICATED', 'Your session has expired');
    }

    const user = await findById(payload.sub);
    if (!user || user.status !== 'active') {
      throw new AppError('UNAUTHENTICATED', 'This account cannot sign in');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new AppError('UNAUTHENTICATED', 'Your session has ended, please sign in again');
    }

    request.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    next();
  } catch (error) {
    next(error);
  }
};
