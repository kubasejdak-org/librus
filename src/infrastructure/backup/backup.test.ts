import { addSubject } from "@/infrastructure/database/subjectFixtures";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createLesson,
  startLesson,
  cycleLessonAttendance,
  addGrade,
  addBehavior,
  setAttendance,
  addSlot,
} from "@/infrastructure/database/diaryRepository";
import {
  addAssessment,
  addContact,
  addEvent,
  addHomework,
  recordMessagePreparation,
  setHomeworkDone,
  setStudentContact,
} from "@/infrastructure/database/organizationRepository";
import { addPoints, setFinalConduct, setFinalGrade, setPromotion } from "@/infrastructure/database/yearRepository";
import { deleteClass } from "@/infrastructure/database/classRemovalRepository";
import { resetAppData } from "@/infrastructure/database/resetRepository";
import { hashPin } from "@/features/auth/pin";
import { createDb, type Db } from "@/infrastructure/database/db";
import { addStudent, createClass, ensureInitialData, updateSettings } from "@/infrastructure/database/schoolRepository";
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
  const subject = (await target.subjects.toArray())[0];
  const enrollment = (await target.enrollments.toArray())[0];
  await addSlot(target, schoolClass.id, { subjectId: subject.id, weekday: 1, startTime: "08:00", endTime: "08:45" });
  const lesson = await createLesson(target, schoolClass.id, "2026-11-30", {
    subjectId: subject.id,
    startTime: "08:00",
    endTime: "08:45",
    topic: "Temat",
  });
  await setAttendance(target, lesson.id, enrollment.id, "late");
  await addGrade(target, enrollment.id, {
    subjectId: subject.id,
    lessonId: lesson.id,
    date: "2026-11-30",
    value: 4,
    modifier: "+",
    reason: "kartkówka",
    description: "",
    notifyParents: false,
  });
  await addBehavior(target, enrollment.id, { date: "2026-11-30", kind: "praise", text: "Brawo" });
  const homework = await addHomework(target, schoolClass.id, {
    subjectId: subject.id,
    description: "Zadanie",
    dueDate: "2026-12-01",
    notifyParents: false,
  });
  await setHomeworkDone(target, homework.id, enrollment.id, true);
  await addAssessment(target, schoolClass.id, {
    subjectId: subject.id,
    kind: "quiz",
    date: "2026-12-02",
    studyTopics: "",
    notifyParents: false,
  });
  await addEvent(target, settings.activeSessionId, { date: "2026-12-06", name: "Mikołajki", description: "" });
  const contact = await addContact(target, "rodzic@przyklad.pl");
  await setStudentContact(target, enrollment.studentId, contact.id, true);
  await setFinalGrade(target, enrollment.id, subject.id, 5);
  await setFinalConduct(target, enrollment.id, "dobre");
  await addPoints(target, enrollment.id, { date: "2026-06-01", amount: "3", reason: "praca" });
  await setPromotion(target, enrollment.id, "promote");
  await recordMessagePreparation(target, {
    preparedAt: "2026-11-30T10:00:00.000Z",
    kind: "general",
    classId: schoolClass.id,
    studentIds: [enrollment.studentId],
    to: ["rodzic@przyklad.pl"],
    bcc: [],
    subject: "Temat",
    body: "Treść",
  });
}

describe("backup", () => {
  it("names files by date", () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe("librus-backup-2026-01-05.json");
  });

  it("round-trips all data through JSON into an empty database", async () => {
    await seed(db);
    await updateSettings(db, { themeColor: "#14213d", themeLightColor: "#c0e0fc" });
    const text = JSON.stringify(await createBackup(db, "test-build"));

    const other = createDb(`librus-${Math.random()}`);
    await restoreBackup(other, parseBackupText(text));

    expect(await createBackup(other, "test-build", new Date(0))).toEqual({
      ...(await createBackup(db, "test-build", new Date(0))),
    });
    expect(await other.students.count()).toBe(1);
    expect((await other.settings.get("app"))?.userPin).not.toBeNull();
    expect((await other.settings.get("app"))?.themeColor).toBe("#14213d");
    expect((await other.settings.get("app"))?.themeLightColor).toBe("#c0e0fc");
    await other.delete();
  });

  it("restores diary data and migrates a version 1 backup without it", async () => {
    await seed(db);
    const current = JSON.parse(JSON.stringify(await createBackup(db, "b")));
    expect(parseBackup(current).data.grades).toHaveLength(1);

    const legacy = JSON.parse(JSON.stringify(current));
    legacy.formatVersion = 1;
    for (const key of ["timetableSlots", "lessons", "attendance", "grades", "behaviorEntries"]) delete legacy.data[key];
    const parsed = parseBackup(legacy);
    expect(parsed.formatVersion).toBe(BACKUP_FORMAT_VERSION);
    expect(parsed.data.lessons).toEqual([]);

    const previous = JSON.parse(JSON.stringify(current));
    previous.formatVersion = 2;
    for (const key of [
      "homework",
      "homeworkCompletions",
      "assessments",
      "calendarEvents",
      "parentContacts",
      "studentContacts",
      "messagePreparations",
    ]) {
      delete previous.data[key];
    }
    expect(parseBackup(previous).data.parentContacts).toEqual([]);

    const older = JSON.parse(JSON.stringify(current));
    older.formatVersion = 3;
    for (const key of ["finalGrades", "finalConducts", "pointEntries", "promotionDecisions"]) delete older.data[key];
    expect(parseBackup(older).data.pointEntries).toEqual([]);

    const versionFour = JSON.parse(JSON.stringify(current));
    versionFour.formatVersion = 4;
    delete versionFour.data.subjectCatalog;
    delete versionFour.data.subjects[0].catalogId;
    const migratedSubjects = parseBackup(versionFour).data;
    expect(migratedSubjects.subjectCatalog).toHaveLength(1);
    expect(migratedSubjects.subjects[0].catalogId).toBe(migratedSubjects.subjectCatalog[0].id);
    expect(migratedSubjects.grades[0].subjectId).toBe(migratedSubjects.subjects[0].id);

    const other = createDb(`librus-${Math.random()}`);
    await restoreBackup(other, parseBackup(current));
    expect(await other.finalGrades.count()).toBe(1);
    expect(await other.pointEntries.count()).toBe(1);
    expect(await other.homeworkCompletions.count()).toBe(1);
    expect(await other.studentContacts.count()).toBe(1);
    expect(await other.attendance.count()).toBe(1);
    expect(await other.behaviorEntries.count()).toBe(1);
    await other.delete();
  });

  it("round-trips an attendance roster and automatically recorded lesson start", async () => {
    await seed(db);
    const [schoolClass] = await db.classes.toArray();
    const [subject] = await db.subjects.toArray();
    const [student] = await db.enrollments.toArray();
    const started = await startLesson(db, schoolClass.id, subject.id, new Date(2026, 11, 12, 9, 15, 20));
    await cycleLessonAttendance(db, started.id, student.id);
    const backup = await createBackup(db, "test");
    const restored = parseBackupText(JSON.stringify(backup));
    expect(restored.data.lessons.find((item) => item.id === started.id)).toEqual(started);
    expect(restored.data.attendance.find((item) => item.lessonId === started.id)).toMatchObject({
      status: "present",
      enrollmentId: student.id,
    });

    started.attendanceRoster = ["unknown-enrollment"];
    const malformed = {
      ...backup,
      data: { ...backup.data, lessons: [started, ...backup.data.lessons.filter((item) => item.id !== started.id)] },
    };
    expect(() => parseBackup(malformed)).toThrow(/powiązania/);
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
    expect(() => parseBackup(broken((c) => (c.data.attendance[0].lessonId = "missing")))).toThrow(/powiązania/);
    expect(() => parseBackup(broken((c) => (c.data.grades[0].value = 9)))).toThrow(BackupError);
    expect(() => parseBackup(broken((c) => (c.data.settings.themeColor = "#xyzxyz")))).toThrow(BackupError);
    expect(() => parseBackup(broken((c) => (c.data.studentContacts[0].contactId = "missing")))).toThrow(/powiązania/);
    expect(() => parseBackup(broken((c) => (c.data.finalConducts[0].conduct = "super")))).toThrow(BackupError);
    expect(() => parseBackup(broken((c) => (c.data.finalGrades[0].subjectId = "missing")))).toThrow(/powiązania/);
    expect(() => parseBackup(broken((c) => (c.data.homeworkCompletions[0].homeworkId = "missing")))).toThrow(
      /powiązania/,
    );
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

describe("permanent removal", () => {
  it("removes all class records while retaining shared students and unrelated data", async () => {
    await seed(db);
    const before = (await createBackup(db, "test")).data;
    const [classA] = before.classes;
    const [shared] = before.enrollments;
    const classB = await createClass(db, classA.yearId, "2A");
    const sharedInB = { ...shared, id: "shared-in-b", classId: classB.id };
    await db.enrollments.add(sharedInB);
    const onlyInA = await addStudent(db, classA.id, { registerNumber: 2, firstName: "Anna", lastName: "Testowa" });
    await setStudentContact(db, onlyInA.student.id, before.parentContacts[0].id, true);
    await addBehavior(db, sharedInB.id, { date: "2026-11-30", kind: "praise", text: "Dobrze" });

    await deleteClass(db, classA.id);
    await expect(deleteClass(db, classA.id)).rejects.toThrow("Nie znaleziono klasy");
    const { data } = parseBackupText(JSON.stringify(await createBackup(db, "test")));
    expect(data.classes).toEqual([classB]);
    expect(data.enrollments).toEqual([sharedInB]);
    expect(data.students).toEqual(before.students);
    expect(data.studentContacts).toEqual(before.studentContacts);
    expect(data.parentContacts).toEqual(before.parentContacts);
    expect(data.calendarEvents).toEqual(before.calendarEvents);
    expect(data.behaviorEntries.map((entry) => entry.enrollmentId)).toEqual([sharedInB.id]);
    for (const key of [
      "subjects",
      "timetableSlots",
      "lessons",
      "attendance",
      "grades",
      "homework",
      "homeworkCompletions",
      "assessments",
      "messagePreparations",
      "finalGrades",
      "finalConducts",
      "pointEntries",
      "promotionDecisions",
    ] as const) {
      expect(data[key], key).toEqual([]);
    }
  });

  it("requires the parent PIN and atomically restores first-launch data", async () => {
    await seed(db);
    await updateSettings(db, { themeColor: "#14213d", lastBackupAt: new Date(0).toISOString() });
    await expect(resetAppData(db, "1234")).rejects.toThrow("najpierw ustaw PIN rodzica");
    await updateSettings(db, { parentPin: await hashPin("9876") });
    const before = await createBackup(db, "test", new Date(0));
    await expect(resetAppData(db, "1234")).rejects.toThrow("Nieprawidłowy PIN");
    expect(await createBackup(db, "test", new Date(0))).toEqual(before);

    const settings = await resetAppData(db, "9876");
    expect(settings).toMatchObject({ userPin: null, parentPin: null, lastBackupAt: null });
    expect(settings.themeColor).toBeUndefined();
    expect(settings.activeYearId).not.toBe(before.data.settings.activeYearId);
    for (const table of db.tables) {
      const expected = ["sessions", "years", "settings"].includes(table.name) ? 1 : 0;
      expect(await table.count(), table.name).toBe(expected);
    }
    expect(await ensureInitialData(db)).toEqual(settings);
  });
});
