import type { CatalogSubject, Subject } from "@/features/school/types";
import { normalizeName } from "@/features/school/validation";
import type { Db } from "./db";
import { DomainError, getClass } from "./schoolRepository";
import { subjectNameKey } from "./subjectMigration";

export async function listSubjectCatalog(db: Db, archived = false): Promise<CatalogSubject[]> {
  const entries = await db.subjectCatalog.toArray();
  return entries
    .filter((entry) => Boolean(entry.archivedAt) === archived)
    .sort((a, b) => a.name.localeCompare(b.name, "pl"));
}

export async function createCatalogSubject(db: Db, name: string): Promise<CatalogSubject> {
  const normalized = normalizeName(name);
  if (!normalized) throw new DomainError("Podaj nazwę przedmiotu.");
  const key = subjectNameKey(normalized);
  return db.transaction("rw", db.subjectCatalog, async () => {
    const existing = await db.subjectCatalog.where("key").equals(key).first();
    if (existing?.archivedAt) throw new DomainError("Ten przedmiot jest w archiwum. Możesz go przywrócić.");
    if (existing) throw new DomainError("Taki przedmiot już istnieje.");
    const subject = { id: crypto.randomUUID(), name: normalized, key, archivedAt: null };
    await db.subjectCatalog.add(subject);
    return subject;
  });
}

export async function setCatalogSubjectArchived(db: Db, id: string, archived: boolean): Promise<void> {
  await db.subjectCatalog.update(id, { archivedAt: archived ? new Date().toISOString() : null });
}

export async function listSubjects(db: Db, classId: string, includeArchived = false): Promise<Subject[]> {
  return db.transaction("r", [db.subjects, db.subjectCatalog], async () => {
    const assigned = await db.subjects.where("classId").equals(classId).toArray();
    const catalog = await db.subjectCatalog.bulkGet(assigned.map((subject) => subject.catalogId));
    return assigned
      .map((subject, index) => ({ ...subject, archivedAt: subject.archivedAt ?? catalog[index]?.archivedAt ?? null }))
      .filter((subject) => includeArchived || !subject.archivedAt)
      .sort((a, b) => a.name.localeCompare(b.name, "pl"));
  });
}

export async function setClassSubject(db: Db, classId: string, catalogId: string, assigned: boolean): Promise<void> {
  await db.transaction("rw", [db.classes, db.subjectCatalog, db.subjects], async () => {
    if (!(await getClass(db, classId))) throw new DomainError("Nie znaleziono klasy.");
    const catalog = await db.subjectCatalog.get(catalogId);
    if (!catalog || catalog.archivedAt) throw new DomainError("Przedmiot jest niedostępny.");
    const existing = await db.subjects.where("[classId+catalogId]").equals([classId, catalogId]).toArray();
    if (!assigned) {
      const archivedAt = new Date().toISOString();
      await db.subjects.bulkPut(existing.filter((item) => !item.archivedAt).map((item) => ({ ...item, archivedAt })));
    } else if (!existing.some((item) => !item.archivedAt)) {
      if (existing[0]) {
        await db.subjects.update(existing[0].id, { archivedAt: null });
      } else {
        await db.subjects.add({ id: crypto.randomUUID(), classId, catalogId, name: catalog.name, archivedAt: null });
      }
    }
  });
}

export async function requireSubjectInClass(db: Db, subjectId: string, classId: string, previousId?: string) {
  const subject = await db.subjects.get(subjectId);
  if (!subject || subject.classId !== classId) throw new DomainError("Wybrany przedmiot nie należy do tej klasy.");
  if (subjectId === previousId) return;
  const catalog = await db.subjectCatalog.get(subject.catalogId);
  if (subject.archivedAt || !catalog || catalog.archivedAt) {
    throw new DomainError("Wybrany przedmiot nie jest już przypisany do tej klasy.");
  }
}
