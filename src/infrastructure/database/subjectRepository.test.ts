import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { createDb } from "./db";
import { createLesson, updateLesson } from "./diaryRepository";
import { createClass, ensureInitialData } from "./schoolRepository";
import {
  createCatalogSubject,
  listSubjectCatalog,
  listSubjects,
  setCatalogSubjectArchived,
  setClassSubject,
} from "./subjectRepository";

it("shares the catalogue while preserving class assignments and lesson references", async () => {
  const db = createDb(`subject-${crypto.randomUUID()}`);
  try {
    const { activeYearId } = await ensureInitialData(db);
    const first = await createClass(db, activeYearId, "1A");
    const second = await createClass(db, activeYearId, "1B");
    const math = await createCatalogSubject(db, "Matematyka");
    await expect(createCatalogSubject(db, " matematyka ")).rejects.toThrow("już istnieje");
    await setClassSubject(db, first.id, math.id, true);
    await setClassSubject(db, second.id, math.id, true);
    const [assigned] = await listSubjects(db, first.id);
    expect((await listSubjects(db, second.id))[0]).toMatchObject({ catalogId: math.id });
    const input = { subjectId: assigned.id, startTime: "08:00", endTime: "08:45", topic: "Ułamki" };
    const lesson = await createLesson(db, first.id, "2026-09-10", input);

    await setClassSubject(db, first.id, math.id, false);
    expect(await listSubjects(db, first.id)).toEqual([]);
    expect(await listSubjects(db, second.id)).toHaveLength(1);
    await expect(createLesson(db, first.id, "2026-09-11", input)).rejects.toThrow("nie jest już przypisany");
    await updateLesson(db, lesson.id, { ...input, topic: "Ułamki zwykłe" });
    expect((await listSubjects(db, first.id, true))[0]).toMatchObject({ id: lesson.subjectId, name: math.name });

    await setCatalogSubjectArchived(db, math.id, true);
    expect(await listSubjectCatalog(db)).toEqual([]);
    expect(await listSubjects(db, second.id)).toEqual([]);
    await expect(setClassSubject(db, first.id, math.id, true)).rejects.toThrow("niedostępny");
    await setCatalogSubjectArchived(db, math.id, false);
    expect(await listSubjects(db, second.id)).toHaveLength(1);
    expect(await listSubjects(db, first.id)).toEqual([]);
    await setClassSubject(db, first.id, math.id, true);
    expect(await listSubjects(db, first.id)).toEqual([assigned]);
    expect(await db.lessons.get(lesson.id)).toMatchObject({ subjectId: assigned.id, topic: "Ułamki zwykłe" });
  } finally {
    await db.delete();
  }
});
