import type {
  Enrollment,
  RosterEntry,
  SchoolClass,
  SchoolSession,
  SchoolYear,
  Settings,
  Student,
} from "@/features/school/types";
import { defaultSchoolYear } from "@/features/school/validation";
import type { Db } from "./db";

export class DomainError extends Error {}

const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();

export async function getSettings(db: Db): Promise<Settings | undefined> {
  return db.settings.get("app");
}

// Creates the first session and school year on an empty database; does nothing otherwise.
export async function ensureInitialData(db: Db, today: Date = new Date()): Promise<Settings> {
  return db.transaction("rw", [db.settings, db.sessions, db.years], async () => {
    const existing = await db.settings.get("app");
    if (existing) return existing;
    const year = defaultSchoolYear(today);
    const session: SchoolSession = { id: newId(), name: "Moja szkoła", createdAt: now(), archivedAt: null };
    const schoolYear: SchoolYear = {
      id: newId(),
      sessionId: session.id,
      label: year.label,
      startDate: year.startDate,
      endDate: year.endDate,
      archivedAt: null,
    };
    const settings: Settings = {
      id: "app",
      userPin: null,
      parentPin: null,
      activeSessionId: session.id,
      activeYearId: schoolYear.id,
      lastBackupAt: null,
    };
    await db.sessions.add(session);
    await db.years.add(schoolYear);
    await db.settings.add(settings);
    return settings;
  });
}

export async function updateSettings(db: Db, changes: Partial<Omit<Settings, "id">>): Promise<void> {
  await db.settings.update("app", changes);
}

export async function getSession(db: Db, id: string) {
  return db.sessions.get(id);
}

export async function getYear(db: Db, id: string) {
  return db.years.get(id);
}

export async function updateSessionName(db: Db, id: string, name: string): Promise<void> {
  await db.sessions.update(id, { name });
}

export async function updateYear(
  db: Db,
  id: string,
  changes: Pick<SchoolYear, "label" | "startDate" | "endDate">,
): Promise<void> {
  await db.years.update(id, changes);
}

export async function listClasses(db: Db, yearId: string): Promise<SchoolClass[]> {
  const classes = await db.classes.where("yearId").equals(yearId).toArray();
  return classes
    .filter((item) => !item.archivedAt)
    .sort((a, b) => a.name.localeCompare(b.name, "pl", { numeric: true }));
}

export async function getClass(db: Db, id: string) {
  const schoolClass = await db.classes.get(id);
  return schoolClass?.archivedAt ? undefined : schoolClass;
}

async function assertClassNameFree(db: Db, yearId: string, name: string) {
  const siblings = await db.classes.where("yearId").equals(yearId).toArray();
  if (siblings.some((item) => !item.archivedAt && item.name.toLowerCase() === name.toLowerCase())) {
    throw new DomainError("Klasa o takiej nazwie już istnieje.");
  }
}

export async function createClass(db: Db, yearId: string, name: string): Promise<SchoolClass> {
  return db.transaction("rw", [db.years, db.classes], async () => {
    if (!(await db.years.get(yearId))) throw new DomainError("Nie znaleziono roku szkolnego.");
    await assertClassNameFree(db, yearId, name);
    const created: SchoolClass = { id: newId(), yearId, name, archivedAt: null };
    await db.classes.add(created);
    return created;
  });
}

export async function listRoster(db: Db, classId: string, archived = false): Promise<RosterEntry[]> {
  const enrollments = (await db.enrollments.where("classId").equals(classId).toArray()).filter(
    (item) => Boolean(item.archivedAt) === archived,
  );
  const students = await db.students.bulkGet(enrollments.map((item) => item.studentId));
  const roster: RosterEntry[] = [];
  enrollments.forEach((enrollment, index) => {
    const student = students[index];
    if (student && !student.archivedAt) roster.push({ enrollment, student });
  });
  return roster.sort((a, b) => a.enrollment.registerNumber - b.enrollment.registerNumber);
}

export async function suggestRegisterNumber(db: Db, classId: string): Promise<number | null> {
  const enrollments = await db.enrollments.where("classId").equals(classId).toArray();
  const used = new Set(enrollments.filter((entry) => !entry.archivedAt).map((entry) => entry.registerNumber));
  let number = 1;
  while (used.has(number)) number++;
  return number <= 9999 ? number : null;
}

async function assertRegisterNumberFree(db: Db, classId: string, registerNumber: number, exceptEnrollmentId?: string) {
  const enrollments = await db.enrollments.where("classId").equals(classId).toArray();
  const taken = enrollments.some(
    (item) => !item.archivedAt && item.registerNumber === registerNumber && item.id !== exceptEnrollmentId,
  );
  if (taken) throw new DomainError("Ten numer w dzienniku jest już zajęty w tej klasie.");
}

export interface StudentInput {
  firstName: string;
  lastName: string;
  registerNumber: number;
}

export async function addStudent(db: Db, classId: string, input: StudentInput): Promise<RosterEntry> {
  return db.transaction("rw", [db.classes, db.students, db.enrollments], async () => {
    if (!(await getClass(db, classId))) throw new DomainError("Nie znaleziono klasy.");
    await assertRegisterNumberFree(db, classId, input.registerNumber);
    const student: Student = {
      id: newId(),
      firstName: input.firstName,
      lastName: input.lastName,
      archivedAt: null,
    };
    const enrollment: Enrollment = {
      id: newId(),
      studentId: student.id,
      classId,
      registerNumber: input.registerNumber,
      archivedAt: null,
    };
    await db.students.add(student);
    await db.enrollments.add(enrollment);
    return { student, enrollment };
  });
}

export async function updateStudent(db: Db, enrollmentId: string, input: StudentInput): Promise<void> {
  await db.transaction("rw", [db.classes, db.students, db.enrollments], async () => {
    const enrollment = await db.enrollments.get(enrollmentId);
    if (!enrollment || enrollment.archivedAt) throw new DomainError("Nie znaleziono ucznia.");
    if (!(await getClass(db, enrollment.classId))) throw new DomainError("Nie znaleziono klasy.");
    await assertRegisterNumberFree(db, enrollment.classId, input.registerNumber, enrollmentId);
    await db.students.update(enrollment.studentId, { firstName: input.firstName, lastName: input.lastName });
    await db.enrollments.update(enrollmentId, { registerNumber: input.registerNumber });
  });
}

export async function setEnrollmentArchived(db: Db, enrollmentId: string, archived: boolean): Promise<void> {
  await db.transaction("rw", [db.classes, db.enrollments], async () => {
    const enrollment = await db.enrollments.get(enrollmentId);
    if (!enrollment) throw new DomainError("Nie znaleziono ucznia.");
    if (!(await getClass(db, enrollment.classId))) throw new DomainError("Nie znaleziono klasy.");
    if (Boolean(enrollment.archivedAt) === archived) return;
    if (!archived) {
      await assertRegisterNumberFree(db, enrollment.classId, enrollment.registerNumber, enrollmentId);
    }
    await db.enrollments.update(enrollmentId, { archivedAt: archived ? now() : null });
  });
}
