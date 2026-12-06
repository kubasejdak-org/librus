import type { CatalogSubject, Subject } from "@/features/school/types";
import { normalizeName } from "@/features/school/validation";

export const subjectNameKey = (name: string) => normalizeName(name).toLocaleLowerCase("pl");

// Keep class subject IDs so existing lessons, grades and other records retain their references.
export function liftClassSubjects(subjects: Omit<Subject, "catalogId">[]) {
  const byName = new Map<string, CatalogSubject>();
  const assignments = subjects.map((subject) => {
    const key = subjectNameKey(subject.name);
    let catalog = byName.get(key);
    if (!catalog) {
      catalog = {
        id: subject.id,
        name: normalizeName(subject.name) || subject.name,
        key,
        archivedAt: subject.archivedAt ?? null,
      };
      byName.set(key, catalog);
    } else if (catalog.archivedAt && !subject.archivedAt) {
      catalog.name = normalizeName(subject.name) || subject.name;
      catalog.archivedAt = null;
    }
    return { ...subject, catalogId: catalog.id, archivedAt: subject.archivedAt ?? null };
  });
  return { catalog: [...byName.values()], assignments };
}
