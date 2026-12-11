import type { Logger } from 'pino';
import type { AuthenticatedUser } from '../../modules/users/user.types';

declare global {
  namespace Express {
    interface Request {
      /** Correlation id, also returned in error bodies. */
      id: string;
      /** Request scoped logger carrying the correlation id. */
      log: Logger;
      /** Present only after the authenticate middleware ran. */
      user?: AuthenticatedUser;
      /** Present when a route validated its query string. */
      validatedQuery?: unknown;
    }
  }
}

export {};
