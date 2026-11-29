import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDb, openDb, type Db } from "./db";
import {
  addStudent,
  addSubject,
  createClass,
  DomainError,
  ensureInitialData,
  listClasses,
  listRoster,
  listSubjects,
  renameSubject,
  updateStudent,
} from "./schoolRepository";

let db: Db;
let name: string;

beforeEach(() => {
  name = `librus-${Math.random()}`;
  db = createDb(name);
});

afterEach(async () => {
  await db.delete();
});

describe("initial data", () => {
  it("creates one session and year on an empty database, once", async () => {
    const first = await ensureInitialData(db, new Date(2026, 10, 29));
    const second = await ensureInitialData(db, new Date(2030, 0, 1));
    expect(second).toEqual(first);
    expect(await db.sessions.count()).toBe(1);
    expect(await db.years.count()).toBe(1);
    expect(first.userPin).toBeNull();
    expect((await db.years.get(first.activeYearId))?.label).toBe("Rok szkolny 2026/2027");
  });
});

describe("classes, students and subjects", () => {
  it("rejects duplicate class names regardless of case and lists naturally sorted", async () => {
    const { activeYearId } = await ensureInitialData(db);
    await createClass(db, activeYearId, "4B");
    await createClass(db, activeYearId, "10A");
    await createClass(db, activeYearId, "1a");
    await expect(createClass(db, activeYearId, "1A")).rejects.toBeInstanceOf(DomainError);
    expect((await listClasses(db, activeYearId)).map((item) => item.name)).toEqual(["1a", "4B", "10A"]);
  });

  it("keeps register numbers unique per class and the roster sorted", async () => {
    const { activeYearId } = await ensureInitialData(db);
    const a = await createClass(db, activeYearId, "1A");
    const b = await createClass(db, activeYearId, "1B");
    await addStudent(db, a.id, { registerNumber: 2, lastName: "Drugi", firstName: "Dawid" });
    await addStudent(db, a.id, { registerNumber: 1, lastName: "Pierwsza", firstName: "Paulina" });
    await expect(addStudent(db, a.id, { registerNumber: 2, lastName: "X", firstName: "Y" })).rejects.toBeInstanceOf(
      DomainError,
    );
    await addStudent(db, b.id, { registerNumber: 2, lastName: "Inny", firstName: "Igor" });

    expect((await listRoster(db, a.id)).map((entry) => entry.student.lastName)).toEqual(["Pierwsza", "Drugi"]);
    // A rejected add must not leave a half-created student behind.
    expect(await db.students.count()).toBe(3);
  });

  it("edits a student, allowing the student's own register number", async () => {
    const { activeYearId } = await ensureInitialData(db);
    const schoolClass = await createClass(db, activeYearId, "1A");
    const { enrollment } = await addStudent(db, schoolClass.id, { registerNumber: 1, lastName: "A", firstName: "B" });
    await addStudent(db, schoolClass.id, { registerNumber: 2, lastName: "C", firstName: "D" });

    await updateStudent(db, enrollment.id, { registerNumber: 1, lastName: "Nowe", firstName: "Imię" });
    await expect(
      updateStudent(db, enrollment.id, { registerNumber: 2, lastName: "Nowe", firstName: "Imię" }),
    ).rejects.toBeInstanceOf(DomainError);
    expect((await listRoster(db, schoolClass.id))[0].student.lastName).toBe("Nowe");
  });

  it("enforces unique subject names per class on add and rename", async () => {
    const { activeYearId } = await ensureInitialData(db);
    const a = await createClass(db, activeYearId, "1A");
    const b = await createClass(db, activeYearId, "1B");
    const math = await addSubject(db, a.id, "Matematyka");
    await addSubject(db, a.id, "Plastyka");
    await addSubject(db, b.id, "Matematyka");

    await expect(addSubject(db, a.id, "matematyka")).rejects.toBeInstanceOf(DomainError);
    await expect(renameSubject(db, math.id, "Plastyka")).rejects.toBeInstanceOf(DomainError);
    await renameSubject(db, math.id, "Matma");
    expect((await listSubjects(db, a.id)).map((item) => item.name)).toEqual(["Matma", "Plastyka"]);
  });
});

describe("opening the database", () => {
  it("keeps stored records across reopen", async () => {
    const { activeYearId } = await ensureInitialData(db);
    await createClass(db, activeYearId, "1A");
    db.close();

    const reopened = await openDb(name);
    if (!reopened.ok) throw reopened.error;
    expect(await listClasses(reopened.db, activeYearId)).toHaveLength(1);
    db = reopened.db;
  });

  it("reports an open failure without touching existing data", async () => {
    const { activeYearId } = await ensureInitialData(db);
    await createClass(db, activeYearId, "1A");
    db.close();

    const spy = vi.spyOn(Dexie.prototype, "open").mockRejectedValueOnce(new Error("upgrade failed"));
    const result = await openDb(name);
    spy.mockRestore();
    expect(result.ok).toBe(false);

    const reopened = await openDb(name);
    if (!reopened.ok) throw reopened.error;
    expect(await listClasses(reopened.db, activeYearId)).toHaveLength(1);
    db = reopened.db;
  });
});
