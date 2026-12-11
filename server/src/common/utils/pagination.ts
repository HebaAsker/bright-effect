import type { PaginationMeta } from './apiResponse';

export interface PaginationInput {
  page: number;
  limit: number;
}

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 60;

export function toSkip(input: PaginationInput): number {
  return (input.page - 1) * input.limit;
}

export function buildPaginationMeta(input: PaginationInput, total: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / input.limit));
  return {
    page: input.page,
    limit: input.limit,
    total,
    totalPages,
    hasNext: input.page < totalPages,
  };
}
