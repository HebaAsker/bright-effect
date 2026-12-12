import type { TFunction } from 'i18next';
import { ApiError } from '../api/httpClient';
import type { FieldErrors, ValidationDetails } from '../types/api';

/** The field-level errors the API returned, when the failure was a 422. */
export function fieldErrorsOf(error: unknown): FieldErrors | null {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_ERROR') return null;
  const details = error.details as ValidationDetails | undefined;
  return details?.fieldErrors ?? null;
}

/**
 * Copies the API's field errors onto a React Hook Form, so a rejected field is
 * marked where the administrator is looking. Paths the form does not render are
 * returned so the caller can show them in a banner instead of losing them.
 */
export function applyServerErrors(
  error: unknown,
  setError: (path: string, message: string) => void,
  knownPaths: string[],
): string[] {
  const fieldErrors = fieldErrorsOf(error);
  if (!fieldErrors) return [];

  const unplaced: string[] = [];
  for (const [path, messages] of Object.entries(fieldErrors)) {
    const message = messages[0] ?? '';
    if (knownPaths.includes(path)) {
      setError(path, message);
    } else {
      unplaced.push(`${path}: ${message}`);
    }
  }
  return unplaced;
}

/** A message safe to show a person: the API's own wording, or a fallback. */
export function messageFor(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    if (error.code === 'RATE_LIMITED') return t('errors.rateLimited');
    if (error.code === 'NETWORK') return t('errors.network');
    return error.message;
  }
  return t('errors.unexpected');
}
