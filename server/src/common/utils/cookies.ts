import type { CookieOptions, Response } from 'express';
import { env, isProduction } from '../../config/env';
import {
  accessTokenTtlMs,
  refreshTokenTtlMs,
} from '../../modules/auth/token.service';

const secure = env.COOKIE_SECURE ?? isProduction;

const baseOptions: CookieOptions = {
  httpOnly: true,
  secure,
  sameSite: 'lax',
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
};

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export const CSRF_COOKIE = 'csrf_token';

export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export function setAuthCookies(
  response: Response,
  tokens: { accessToken: string; refreshToken: string },
  csrfToken: string,
): void {
  response.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseOptions,
    path: '/api/v1',
    maxAge: accessTokenTtlMs,
  });

  response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseOptions,
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshTokenTtlMs,
  });

  // Readable by the client on purpose: it is the double submit half of CSRF
  // protection, and it is worthless to an attacker who cannot read cookies.
  response.cookie(CSRF_COOKIE, csrfToken, {
    ...baseOptions,
    httpOnly: false,
    path: '/',
    maxAge: refreshTokenTtlMs,
  });
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie(ACCESS_COOKIE, { ...baseOptions, path: '/api/v1' });
  response.clearCookie(REFRESH_COOKIE, { ...baseOptions, path: REFRESH_COOKIE_PATH });
  response.clearCookie(CSRF_COOKIE, { ...baseOptions, httpOnly: false, path: '/' });
}
