/**
 * Tracks which documents point at a record in another collection, so a delete
 * can be refused while something still uses it. Modules register their own
 * checks when they are added, which keeps the guard accurate without a central
 * list that silently goes out of date.
 */
export interface ReferenceHit {
  sourceModel: string;
  field: string;
  documentId: string;
  label: string;
}

export interface ReferenceCheck {
  /** The collection being referenced, for example "Category". */
  targetModel: string;
  sourceModel: string;
  field: string;
  find: (targetId: string) => Promise<Array<{ documentId: string; label: string }>>;
}

const checks: ReferenceCheck[] = [];

export function registerReferenceCheck(check: ReferenceCheck): void {
  checks.push(check);
}

export async function findReferences(targetModel: string, targetId: string): Promise<ReferenceHit[]> {
  const relevant = checks.filter((check) => check.targetModel === targetModel);
  const results = await Promise.all(
    relevant.map(async (check) => {
      const hits = await check.find(targetId);
      return hits.map((hit) => ({
        sourceModel: check.sourceModel,
        field: check.field,
        documentId: hit.documentId,
        label: hit.label,
      }));
    }),
  );

  return results.flat();
}
