export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

export interface SuccessBody<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export function success<T>(data: T, meta?: PaginationMeta): SuccessBody<T> {
  return meta ? { success: true, data, meta } : { success: true, data };
}

export function errorBody(
  code: string,
  message: string,
  requestId?: string,
  details?: unknown,
): ErrorBody {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
      ...(requestId ? { requestId } : {}),
    },
  };
}
