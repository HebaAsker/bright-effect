import type { RequestHandler } from 'express';
import { isDatabaseConnected } from '../../config/database';
import { success } from '../../common/utils/apiResponse';

const startedAt = Date.now();

export const getHealth: RequestHandler = (_request, response) => {
  const databaseConnected = isDatabaseConnected();

  response.status(databaseConnected ? 200 : 503).json(
    success({
      status: databaseConnected ? 'ok' : 'degraded',
      database: databaseConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      environment: process.env.NODE_ENV ?? 'development',
    }),
  );
};
