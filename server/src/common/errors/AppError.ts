import { errorCodes, type ErrorCode } from './errorCodes';

/**
 * An error the application throws on purpose. Anything else that reaches the
 * error handler is treated as a bug and logged with a stack trace.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;
  readonly isOperational = true;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = errorCodes[code];
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError('NOT_FOUND', message);
  }

  static validation(message = 'Request is invalid', details?: unknown): AppError {
    return new AppError('VALIDATION_ERROR', message, details);
  }

  static conflict(message = 'Request conflicts with the current state'): AppError {
    return new AppError('CONFLICT', message);
  }

  static forbidden(message = 'Not allowed'): AppError {
    return new AppError('FORBIDDEN', message);
  }
}
