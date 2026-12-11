import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from './env';

const windowMs = env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;

export const globalRateLimiter = rateLimit({
  windowMs,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  // Bucket by IPv6 subnet so one host cannot rotate addresses to bypass the limit.
  keyGenerator: (request) => ipKeyGenerator(request.ip ?? ''),
  handler: (request, response) => {
    response.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait and try again.',
        requestId: request.id,
      },
    });
  },
});
