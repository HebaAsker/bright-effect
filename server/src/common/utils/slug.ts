import { randomBytes } from 'node:crypto';

/**
 * Builds a URL slug from a title. Arabic titles do not transliterate reliably,
 * so a title with no Latin characters falls back to a short random slug that
 * the administrator can edit in the dashboard.
 */
export function slugify(input: string): string {
  const base = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

  return base || `item-${randomBytes(3).toString('hex')}`;
}

/**
 * Finds a free slug in the collection, appending -2, -3 and so on. Uniqueness
 * is still enforced by the database index; this only avoids the common case of
 * a failed insert on a duplicate.
 */
export async function buildUniqueSlug(
  desired: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(desired);
  if (!(await exists(base))) return base;

  for (let suffix = 2; suffix <= 50; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!(await exists(candidate))) return candidate;
  }

  return `${base}-${randomBytes(3).toString('hex')}`;
}
