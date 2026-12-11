import type { Logger } from 'pino';

declare global {
  namespace Express {
    interface Request {
      /** Correlation id, also returned in error bodies. */
      id: string;
      /** Request scoped logger carrying the correlation id. */
      log: Logger;
    }
  }
}

export {};
