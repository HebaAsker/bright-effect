import type { CorsOptions } from 'cors';
import { AppError } from '../common/errors/AppError';
import { corsOrigins } from './env';

export const corsOptions: CorsOptions = {
  credentials: true,
  origin(origin, callback) {
    // Same-origin or non-browser requests arrive without an Origin header.
    if (!origin) {
      callback(null, true);
      return;
    }

    if (corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError('FORBIDDEN', `Origin ${origin} is not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  maxAge: 600,
};
