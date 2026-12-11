import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Replaces the request part with the parsed value, so downstream code sees only
 * validated and coerced data. Zod failures are formatted by the error handler.
 */
export function validate(schema: ZodType, part: RequestPart = 'body'): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request[part]);

    if (!result.success) {
      next(result.error);
      return;
    }

    if (part === 'query') {
      // Express 5 exposes query as a getter, so assign onto a mutable copy.
      Object.defineProperty(request, 'validatedQuery', { value: result.data, writable: false });
    } else {
      request[part] = result.data;
    }

    next();
  };
}
