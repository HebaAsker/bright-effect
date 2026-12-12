import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { corsOptions } from './config/cors';
import { globalRateLimiter } from './config/rateLimit';
import { requestContext } from './common/middleware/requestContext';
import { sanitizeRequest } from './common/middleware/sanitize';
import { notFound } from './common/middleware/notFound';
import { errorHandler } from './common/errors/errorHandler';
import { apiRouter } from './routes';
// Side effect: every module registers its reference guards before serving.
import './common/db/referenceChecks';

export const API_PREFIX = '/api/v1';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  // Uploaded images are served by the API and embedded by the client, which is
  // a different origin in development, so they must be readable cross-origin.
  // Everything else keeps the default same-origin policy.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  // Context first: every later middleware, including the CORS guard and the
  // error handler, expects a request id and a request scoped logger.
  app.use(requestContext);
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  // Strip Mongo operator keys before any route reads the body or query.
  app.use(sanitizeRequest);
  app.use(globalRateLimiter);

  app.use(API_PREFIX, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
