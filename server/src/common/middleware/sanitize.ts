import type { RequestHandler } from 'express';

const isOperatorKey = (key: string): boolean => key.startsWith('$') || key.includes('.');

/**
 * Removes Mongo operator keys from anything the client sends, so a body such as
 * {"email": {"$ne": null}} cannot reach a query. Validation schemas already drop
 * unknown fields; this closes the gap for any value that reaches a query first.
 */
function scrub(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(scrub);
  if (!value || typeof value !== 'object') return value;

  const clean: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (isOperatorKey(key)) continue;
    clean[key] = scrub(entry);
  }
  return clean;
}

export const sanitizeRequest: RequestHandler = (request, _response, next) => {
  if (request.body && typeof request.body === 'object') {
    request.body = scrub(request.body);
  }
  if (request.params) {
    request.params = scrub(request.params) as typeof request.params;
  }
  if (request.query && typeof request.query === 'object') {
    // Express 5 exposes query as a getter, so replace it on a mutable copy.
    Object.defineProperty(request, 'query', {
      value: scrub(request.query),
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
  next();
};
