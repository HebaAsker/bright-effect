import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { isProduction } from '../../config/env';
import { logger as rootLogger } from '../../config/logger';
import { AppError } from './AppError';
import type { ErrorCode } from './errorCodes';
import { errorBody } from '../utils/apiResponse';

interface NormalizedError {
  code: ErrorCode;
  status: number;
  message: string;
  details?: unknown;
  /** True when the error is a bug rather than a rejected request. */
  unexpected: boolean;
}

function fromZodError(error: ZodError): NormalizedError {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_';
    fieldErrors[path] = [...(fieldErrors[path] ?? []), issue.message];
  }

  return {
    code: 'VALIDATION_ERROR',
    status: 422,
    message: 'Request is invalid',
    details: { fieldErrors },
    unexpected: false,
  };
}

function fromMongoError(error: {
  name?: string;
  code?: number;
  keyValue?: unknown;
}): NormalizedError | null {
  if (error.code === 11000) {
    return {
      code: 'CONFLICT',
      status: 409,
      message: 'A record with the same unique value already exists',
      details: { duplicateKey: error.keyValue },
      unexpected: false,
    };
  }

  if (error.name === 'ValidationError') {
    return {
      code: 'VALIDATION_ERROR',
      status: 422,
      message: 'The record failed validation',
      unexpected: false,
    };
  }

  if (error.name === 'CastError') {
    return {
      code: 'VALIDATION_ERROR',
      status: 422,
      message: 'A value in the request has the wrong type',
      unexpected: false,
    };
  }

  return null;
}

/** Multer reports its own errors; map them so upload failures stay consistent. */
function fromMulterError(error: { name?: string; code?: string }): NormalizedError | null {
  if (error.name !== 'MulterError') return null;

  if (error.code === 'LIMIT_FILE_SIZE') {
    return {
      code: 'PAYLOAD_TOO_LARGE',
      status: 413,
      message: 'The file is larger than the allowed limit',
      unexpected: false,
    };
  }

  return {
    code: 'VALIDATION_ERROR',
    status: 422,
    message: 'The uploaded file was rejected',
    details: { uploadCode: error.code },
    unexpected: false,
  };
}

function normalize(error: unknown): NormalizedError {
  if (error instanceof AppError) {
    return {
      code: error.code,
      status: error.status,
      message: error.message,
      details: error.details,
      unexpected: false,
    };
  }

  if (error instanceof ZodError) {
    return fromZodError(error);
  }

  if (error && typeof error === 'object') {
    const multerError = fromMulterError(error as { name?: string; code?: string });
    if (multerError) {
      return multerError;
    }

    const mongoError = fromMongoError(
      error as { name?: string; code?: number; keyValue?: unknown },
    );
    if (mongoError) {
      return mongoError;
    }
  }

  return {
    code: 'INTERNAL',
    status: 500,
    message: 'Something went wrong on our side',
    unexpected: true,
  };
}

/**
 * The only place that formats an error response. Every route throws instead of
 * writing its own error body, so the shape stays identical across the API.
 */
export const errorHandler: ErrorRequestHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const normalized = normalize(error);
  // An error can be raised before the request context middleware ran, so the
  // request scoped logger is not guaranteed to exist here.
  const log = request.log ?? rootLogger;

  if (normalized.unexpected) {
    log.error({ err: error }, 'unhandled error');
  } else {
    log.warn({ code: normalized.code, status: normalized.status, err: error }, 'request rejected');
  }

  const details = normalized.unexpected && isProduction ? undefined : normalized.details;

  response
    .status(normalized.status)
    .json(errorBody(normalized.code, normalized.message, request.id, details));
};
