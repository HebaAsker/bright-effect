import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../../config/env';
import { authenticate } from '../../common/middleware/authenticate';
import { requireCsrf } from '../../common/middleware/csrf';
import { validate } from '../../common/middleware/validate';
import { loginSchema } from './auth.validation';
import * as authController from './auth.controller';

const loginLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (request) => {
    const email =
      typeof request.body === 'object' && request.body !== null && 'email' in request.body
        ? String((request.body as { email?: unknown }).email ?? '')
        : '';
    return `${ipKeyGenerator(request.ip ?? '')}:${email.toLowerCase()}`;
  },
  handler: (request, response) => {
    response.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many sign in attempts. Try again in a few minutes.',
        requestId: request.id,
      },
    });
  },
});

const refreshLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (request) => ipKeyGenerator(request.ip ?? ''),
});

export const authRouter: Router = Router();

authRouter.post('/login', loginLimiter, validate(loginSchema), authController.login);
authRouter.post('/refresh', refreshLimiter, requireCsrf, authController.refresh);
authRouter.post('/logout', authenticate, requireCsrf, authController.logout);
authRouter.get('/me', authenticate, authController.me);
