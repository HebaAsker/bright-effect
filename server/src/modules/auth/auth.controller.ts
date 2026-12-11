import type { RequestHandler } from 'express';
import { AppError } from '../../common/errors/AppError';
import { success } from '../../common/utils/apiResponse';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from '../../common/utils/cookies';
import * as authService from './auth.service';
import type { LoginBody } from './auth.validation';

export const login: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as LoginBody;
    const session = await authService.login(body);

    setAuthCookies(
      response,
      { accessToken: session.accessToken, refreshToken: session.refreshToken },
      session.csrfToken,
    );

    request.log.info({ userId: session.user.id }, 'administrator signed in');
    response.status(200).json(success({ user: session.user, csrfToken: session.csrfToken }));
  } catch (error) {
    next(error);
  }
};

export const refresh: RequestHandler = async (request, response, next) => {
  try {
    const token = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    const session = await authService.refresh(token);

    setAuthCookies(
      response,
      { accessToken: session.accessToken, refreshToken: session.refreshToken },
      session.csrfToken,
    );

    response.status(200).json(success({ user: session.user, csrfToken: session.csrfToken }));
  } catch (error) {
    clearAuthCookies(response);
    next(error);
  }
};

export const logout: RequestHandler = async (request, response, next) => {
  try {
    if (!request.user) {
      throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
    }

    await authService.logout(request.user.id);
    clearAuthCookies(response);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const me: RequestHandler = async (request, response, next) => {
  try {
    if (!request.user) {
      throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
    }

    const session = await authService.currentSession(request.user.id);
    response.status(200).json(success(session));
  } catch (error) {
    next(error);
  }
};
