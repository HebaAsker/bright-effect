import type { LocalizedValue } from '../db/localizedSchemas';

export type Locale = 'ar' | 'en';

export function isLocalizedComplete(value: LocalizedValue | null | undefined): boolean {
  if (!value) return false;
  return Boolean(value.ar?.trim()) && Boolean(value.en?.trim());
}

/** Returns the string for one locale, or null when that translation is missing. */
export function pickLocalized(value: LocalizedValue | null | undefined, locale: Locale): string | null {
  if (!value) return null;
  const text = value[locale]?.trim();
  return text ? text : null;
}

export function listMissingTranslations(
  fields: Record<string, LocalizedValue | null | undefined>,
): string[] {
  return Object.entries(fields)
    .filter(([, value]) => !isLocalizedComplete(value))
    .map(([name]) => name);
}
