import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../../config/logger';

export const requestContext: RequestHandler = (request, response, next) => {
  const incomingId = request.header('x-request-id');
  const requestId = incomingId && incomingId.length <= 100 ? incomingId : randomUUID();

  request.id = requestId;
  request.log = logger.child({ requestId });
  response.setHeader('x-request-id', requestId);

  next();
};
