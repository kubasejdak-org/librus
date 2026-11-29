import type {
  Enrollment,
  SchoolClass,
  SchoolSession,
  SchoolYear,
  Settings,
  Student,
  Subject,
} from "@/features/school/types";
import type { Db } from "@/infrastructure/database/db";

export const BACKUP_FORMAT = "librus-backup";
// Independent of the Dexie schema version. Add a migration step in `migrateToCurrent` when it changes.
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupData {
  settings: Settings;
  sessions: SchoolSession[];
  years: SchoolYear[];
  classes: SchoolClass[];
  students: Student[];
  enrollments: Enrollment[];
  subjects: Subject[];
}

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  exportedAt: string;
  appBuild: string;
  data: BackupData;
}

export class BackupError extends Error {}

export function backupFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `librus-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

export async function createBackup(db: Db, buildId: string, now: Date = new Date()): Promise<BackupEnvelope> {
  const tables = [db.settings, db.sessions, db.years, db.classes, db.students, db.enrollments, db.subjects];
  return db.transaction("r", tables, async () => {
    const settings = await db.settings.get("app");
    if (!settings) throw new BackupError("Brak danych do zapisania w kopii zapasowej.");
    return {
      format: BACKUP_FORMAT,
      formatVersion: BACKUP_FORMAT_VERSION,
      exportedAt: now.toISOString(),
      appBuild: buildId,
      data: {
        settings,
        sessions: await db.sessions.toArray(),
        years: await db.years.toArray(),
        classes: await db.classes.toArray(),
        students: await db.students.toArray(),
        enrollments: await db.enrollments.toArray(),
        subjects: await db.subjects.toArray(),
      },
    };
  });
}

type Raw = Record<string, unknown>;

function fail(message: string): never {
  throw new BackupError(message);
}

const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isNullableString = (value: unknown) => value === null || typeof value === "string";

function records(value: unknown, name: string, check: (item: Raw) => boolean): Raw[] {
  if (!Array.isArray(value) || !value.every((item) => isRecord(item) && check(item))) {
    fail(`Plik kopii zapasowej jest uszkodzony (sekcja „${name}”).`);
  }
  return value as Raw[];
}

function checkPin(value: unknown): boolean {
  return (
    value === null ||
    (isRecord(value) && isString(value.salt) && isString(value.hash) && typeof value.iterations === "number")
  );
}

function ensureUniqueIds(items: { id: string }[], name: string) {
  if (new Set(items.map((item) => item.id)).size !== items.length) {
    fail(`Plik kopii zapasowej jest uszkodzony (powtórzone identyfikatory w sekcji „${name}”).`);
  }
}

function migrateToCurrent(envelope: Raw): Raw {
  // Only format version 1 exists. Future versions: transform `envelope.data` step by step up to the current version.
  return envelope;
}

export function parseBackup(raw: unknown): BackupEnvelope {
  if (!isRecord(raw) || raw.format !== BACKUP_FORMAT) fail("To nie jest plik kopii zapasowej aplikacji Librus.");
  if (typeof raw.formatVersion !== "number" || !Number.isInteger(raw.formatVersion) || raw.formatVersion < 1) {
    fail("Plik kopii zapasowej ma nieprawidłową wersję formatu.");
  }
  if (raw.formatVersion > BACKUP_FORMAT_VERSION) {
    fail("Ta kopia zapasowa pochodzi z nowszej wersji aplikacji. Zaktualizuj aplikację i spróbuj ponownie.");
  }
  const envelope = migrateToCurrent(raw);
  const data = envelope.data;
  if (!isRecord(data)) fail("Plik kopii zapasowej nie zawiera danych.");

  const settings = data.settings;
  if (
    !isRecord(settings) ||
    settings.id !== "app" ||
    !checkPin(settings.userPin) ||
    !checkPin(settings.parentPin) ||
    !isString(settings.activeSessionId) ||
    !isString(settings.activeYearId) ||
    !isNullableString(settings.lastBackupAt)
  ) {
    fail("Plik kopii zapasowej jest uszkodzony (sekcja „settings”).");
  }

  const sessions = records(data.sessions, "sessions", (i) => isString(i.id) && isString(i.name));
  const years = records(
    data.years,
    "years",
    (i) => isString(i.id) && isString(i.sessionId) && isString(i.label) && isString(i.startDate) && isString(i.endDate),
  );
  const classes = records(data.classes, "classes", (i) => isString(i.id) && isString(i.yearId) && isString(i.name));
  const students = records(
    data.students,
    "students",
    (i) => isString(i.id) && isString(i.firstName) && isString(i.lastName),
  );
  const enrollments = records(
    data.enrollments,
    "enrollments",
    (i) => isString(i.id) && isString(i.studentId) && isString(i.classId) && Number.isInteger(i.registerNumber),
  );
  const subjects = records(data.subjects, "subjects", (i) => isString(i.id) && isString(i.classId) && isString(i.name));

  for (const [items, name] of [
    [sessions, "sessions"],
    [years, "years"],
    [classes, "classes"],
    [students, "students"],
    [enrollments, "enrollments"],
    [subjects, "subjects"],
  ] as const) {
    ensureUniqueIds(items as unknown as { id: string }[], name);
  }

  const ids = (items: Raw[]) => new Set(items.map((item) => item.id));
  const sessionIds = ids(sessions);
  const yearIds = ids(years);
  const classIds = ids(classes);
  const studentIds = ids(students);
  const referencesValid =
    sessionIds.has(settings.activeSessionId as string) &&
    yearIds.has(settings.activeYearId as string) &&
    years.every((item) => sessionIds.has(item.sessionId as string)) &&
    classes.every((item) => yearIds.has(item.yearId as string)) &&
    enrollments.every((item) => studentIds.has(item.studentId as string) && classIds.has(item.classId as string)) &&
    subjects.every((item) => classIds.has(item.classId as string));
  if (!referencesValid) fail("Plik kopii zapasowej jest uszkodzony (niespójne powiązania danych).");

  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : "",
    appBuild: typeof raw.appBuild === "string" ? raw.appBuild : "",
    data: {
      settings: settings as unknown as Settings,
      sessions: sessions as unknown as SchoolSession[],
      years: years as unknown as SchoolYear[],
      classes: classes as unknown as SchoolClass[],
      students: students as unknown as Student[],
      enrollments: enrollments as unknown as Enrollment[],
      subjects: subjects as unknown as Subject[],
    },
  };
}

export function parseBackupText(text: string): BackupEnvelope {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    fail("Plik nie jest poprawnym plikiem JSON.");
  }
  return parseBackup(raw);
}

// Replaces all data in one transaction; a failure rolls back and leaves current data untouched.
export async function restoreBackup(db: Db, envelope: BackupEnvelope): Promise<void> {
  const { data } = envelope;
  const tables = [db.settings, db.sessions, db.years, db.classes, db.students, db.enrollments, db.subjects];
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));
    await db.settings.add(data.settings);
    await db.sessions.bulkAdd(data.sessions);
    await db.years.bulkAdd(data.years);
    await db.classes.bulkAdd(data.classes);
    await db.students.bulkAdd(data.students);
    await db.enrollments.bulkAdd(data.enrollments);
    await db.subjects.bulkAdd(data.subjects);
  });
}
