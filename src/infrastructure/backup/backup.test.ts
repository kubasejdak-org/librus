import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashPin } from "@/features/auth/pin";
import { createDb, type Db } from "@/infrastructure/database/db";
import {
  addStudent,
  addSubject,
  createClass,
  ensureInitialData,
  updateSettings,
} from "@/infrastructure/database/schoolRepository";
import {
  BACKUP_FORMAT_VERSION,
  backupFileName,
  BackupError,
  createBackup,
  parseBackup,
  parseBackupText,
  restoreBackup,
} from "./backup";

let db: Db;

beforeEach(() => {
  db = createDb(`librus-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

async function seed(target: Db) {
  const settings = await ensureInitialData(target);
  const schoolClass = await createClass(target, settings.activeYearId, "1A");
  await addStudent(target, schoolClass.id, { registerNumber: 1, lastName: "Testowy", firstName: "Jan" });
  await addSubject(target, schoolClass.id, "Plastyka");
  await updateSettings(target, { userPin: await hashPin("1234") });
}

describe("backup", () => {
  it("names files by date", () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe("librus-backup-2026-01-05.json");
  });

  it("round-trips all data through JSON into an empty database", async () => {
    await seed(db);
    const text = JSON.stringify(await createBackup(db, "test-build"));

    const other = createDb(`librus-${Math.random()}`);
    await restoreBackup(other, parseBackupText(text));

    expect(await createBackup(other, "test-build", new Date(0))).toEqual({
      ...(await createBackup(db, "test-build", new Date(0))),
    });
    expect(await other.students.count()).toBe(1);
    expect((await other.settings.get("app"))?.userPin).not.toBeNull();
    await other.delete();
  });

  it("replaces existing data on restore", async () => {
    await seed(db);
    const backup = await createBackup(db, "b");
    const settings = (await db.settings.get("app"))!;
    await createClass(db, settings.activeYearId, "2B");

    await restoreBackup(db, parseBackup(JSON.parse(JSON.stringify(backup))));

    expect(await db.classes.count()).toBe(1);
  });

  it("rejects malformed, unsupported and inconsistent files", async () => {
    await seed(db);
    const valid = JSON.parse(JSON.stringify(await createBackup(db, "b")));
    const broken = (change: (copy: typeof valid) => void) => {
      const copy = JSON.parse(JSON.stringify(valid));
      change(copy);
      return copy;
    };

    expect(() => parseBackupText("{not json")).toThrow(BackupError);
    expect(() => parseBackup({ foo: 1 })).toThrow(BackupError);
    expect(() => parseBackup(broken((c) => (c.formatVersion = BACKUP_FORMAT_VERSION + 1)))).toThrow(/nowszej/);
    expect(() => parseBackup(broken((c) => delete c.data.students))).toThrow(BackupError);
    expect(() => parseBackup(broken((c) => (c.data.enrollments[0].classId = "missing")))).toThrow(/powiązania/);
    expect(() => parseBackup(broken((c) => c.data.classes.push(c.data.classes[0])))).toThrow(/powtórzone/);
    expect(() => parseBackup(broken((c) => (c.data.settings.activeYearId = "missing")))).toThrow(BackupError);
  });

  it("rolls back a failing restore and keeps current data", async () => {
    await seed(db);
    const backup = parseBackup(JSON.parse(JSON.stringify(await createBackup(db, "b"))));
    // Same student id twice passes shape checks only if bypassed; force a constraint failure inside the transaction.
    backup.data.students.push({ ...backup.data.students[0] });

    await expect(restoreBackup(db, backup)).rejects.toBeDefined();

    expect(await db.classes.count()).toBe(1);
    expect(await db.students.count()).toBe(1);
  });
});
