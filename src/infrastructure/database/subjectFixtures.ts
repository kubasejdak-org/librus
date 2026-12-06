import type { Db } from "./db";
import { subjectNameKey } from "./subjectMigration";
import { createCatalogSubject, listSubjects, setClassSubject } from "./subjectRepository";

// Shared by development and automated fixtures.
export async function addSubject(db: Db, classId: string, name: string) {
  const subject =
    (await db.subjectCatalog.where("key").equals(subjectNameKey(name)).first()) ??
    (await createCatalogSubject(db, name));
  await setClassSubject(db, classId, subject.id, true);
  return (await listSubjects(db, classId)).find((item) => item.catalogId === subject.id)!;
}
