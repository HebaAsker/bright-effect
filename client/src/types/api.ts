export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/** Field paths to messages, keyed the way the server keys Zod issues. */
export type FieldErrors = Record<string, string[]>;

/** `details` of a VALIDATION_ERROR, as the server formats it. */
export interface ValidationDetails {
  fieldErrors?: FieldErrors;
  [key: string]: unknown;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  uptimeSeconds: number;
  environment: string;
}
