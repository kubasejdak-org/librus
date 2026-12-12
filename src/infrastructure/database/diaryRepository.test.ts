import { addSubject } from "./subjectFixtures";
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, openDb, type Db } from "./db";
import {
  addBehavior,
  addGrade,
  addSlot,
  clearAttendance,
  createLesson,
  deleteLesson,
  listClassGrades,
  listEnrollmentAttendance,
  listEnrollmentBehavior,
  listLessonAttendance,
  listLessons,
  listSlots,
  cycleLessonAttendance,
  listSubjectLessons,
  startLesson,
  setAttendance,
  updateGrade,
  updateSlot,
} from "./diaryRepository";
import { addStudent, createClass, DomainError, ensureInitialData, setEnrollmentArchived } from "./schoolRepository";

let db: Db;
let name: string;

beforeEach(() => {
  name = `librus-${Math.random()}`;
  db = createDb(name);
});

afterEach(async () => {
  await db.delete();
});

async function setup() {
  const settings = await ensureInitialData(db);
  const schoolClass = await createClass(db, settings.activeYearId, "1A");
  const other = await createClass(db, settings.activeYearId, "1B");
  const math = await addSubject(db, schoolClass.id, "Matematyka");
  const art = await addSubject(db, schoolClass.id, "Plastyka");
  const foreign = await addSubject(db, other.id, "Muzyka");
  const ann = await addStudent(db, schoolClass.id, { registerNumber: 1, lastName: "A", firstName: "Anna" });
  const jan = await addStudent(db, schoolClass.id, { registerNumber: 2, lastName: "B", firstName: "Jan" });
  const outsider = await addStudent(db, other.id, { registerNumber: 1, lastName: "C", firstName: "Ola" });
  return { schoolClass, math, art, foreign, ann: ann.enrollment, jan: jan.enrollment, outsider: outsider.enrollment };
}

const lessonInput = (subjectId: string, startTime = "08:00", endTime = "08:45") => ({
  subjectId,
  startTime,
  endTime,
  topic: "  Ułamki ",
});

describe("timetable", () => {
  it("lists slots by weekday and time and rejects overlaps and foreign subjects", async () => {
    const { schoolClass, math, art, foreign } = await setup();
    await addSlot(db, schoolClass.id, { subjectId: art.id, weekday: 2, startTime: "09:00", endTime: "09:45" });
    const first = await addSlot(db, schoolClass.id, {
      subjectId: math.id,
      weekday: 1,
      startTime: "08:00",
      endTime: "08:45",
    });

    await expect(
      addSlot(db, schoolClass.id, { subjectId: art.id, weekday: 1, startTime: "08:30", endTime: "09:15" }),
    ).rejects.toBeInstanceOf(DomainError);
    await expect(
      addSlot(db, schoolClass.id, { subjectId: foreign.id, weekday: 3, startTime: "08:00", endTime: "08:45" }),
    ).rejects.toBeInstanceOf(DomainError);
    // A slot may be edited without clashing with itself.
    await updateSlot(db, first.id, { subjectId: math.id, weekday: 1, startTime: "08:00", endTime: "08:50" });

    expect((await listSlots(db, schoolClass.id)).map((slot) => [slot.weekday, slot.endTime])).toEqual([
      [1, "08:50"],
      [2, "09:45"],
    ]);
  });
});

describe("lessons and attendance", () => {
  it("creates lessons per date with trimmed topic and validated times and subject", async () => {
    const { schoolClass, math, foreign } = await setup();
    const lesson = await createLesson(db, schoolClass.id, "2026-11-30", lessonInput(math.id));
    await createLesson(db, schoolClass.id, "2026-11-30", lessonInput(math.id, "07:00", "07:45"));
    await createLesson(db, schoolClass.id, "2026-12-01", lessonInput(math.id));

    expect(lesson.topic).toBe("Ułamki");
    expect((await listLessons(db, schoolClass.id, "2026-11-30")).map((item) => item.startTime)).toEqual([
      "07:00",
      "08:00",
    ]);
    await expect(
      createLesson(db, schoolClass.id, "2026-11-30", lessonInput(math.id, "09:00", "08:00")),
    ).rejects.toThrow();
    await expect(createLesson(db, schoolClass.id, "2026-11-30", lessonInput(foreign.id))).rejects.toBeInstanceOf(
      DomainError,
    );
  });

  it("keeps one attendance record per student and lesson, and allows correcting and clearing it", async () => {
    const { schoolClass, math, ann, outsider } = await setup();
    const lesson = await createLesson(db, schoolClass.id, "2026-11-30", lessonInput(math.id));

    await setAttendance(db, lesson.id, ann.id, "late");
    await setAttendance(db, lesson.id, ann.id, "present");
    expect((await listLessonAttendance(db, lesson.id)).map((item) => item.status)).toEqual(["present"]);
    await expect(setAttendance(db, lesson.id, outsider.id, "present")).rejects.toBeInstanceOf(DomainError);

    await clearAttendance(db, lesson.id, ann.id);
    expect(await listLessonAttendance(db, lesson.id)).toEqual([]);
  });

  it("starts independent lessons at the device time and keeps their attendance rosters", async () => {
    const { schoolClass, math, art, ann, jan, outsider } = await setup();
    const legacy = await createLesson(db, schoolClass.id, "2026-11-29", lessonInput(math.id));
    const first = await startLesson(db, schoolClass.id, math.id, new Date(2026, 10, 30, 8, 1, 5));
    const second = await startLesson(db, schoolClass.id, math.id, new Date(2026, 10, 30, 8, 1, 25));
    const otherSubject = await startLesson(db, schoolClass.id, art.id, new Date(2026, 10, 30, 8, 1, 25));
    expect((await listSubjectLessons(db, schoolClass.id, math.id)).map((item) => item.id)).toEqual([
      second.id,
      first.id,
      legacy.id,
    ]);
    expect(first).toMatchObject({
      date: "2026-11-30",
      startTime: "08:01",
      endTime: "",
      slotId: null,
      attendanceRoster: [ann.id, jan.id],
    });

    await setEnrollmentArchived(db, ann.id, true);
    const newcomer = await addStudent(db, schoolClass.id, { registerNumber: 1, firstName: "Ewa", lastName: "Testowa" });
    await expect(cycleLessonAttendance(db, first.id, outsider.id)).rejects.toBeInstanceOf(DomainError);
    await expect(cycleLessonAttendance(db, first.id, newcomer.enrollment.id)).rejects.toBeInstanceOf(DomainError);
    for (const mark of ["present", "absent", "late"]) {
      await cycleLessonAttendance(db, first.id, ann.id);
      expect((await listLessonAttendance(db, first.id)).map((entry) => entry.status)).toEqual([mark]);
    }
    await cycleLessonAttendance(db, first.id, ann.id);
    expect(await listLessonAttendance(db, first.id)).toEqual([]);
    await Promise.all([cycleLessonAttendance(db, first.id, ann.id), cycleLessonAttendance(db, first.id, ann.id)]);
    expect((await listLessonAttendance(db, first.id)).map((entry) => entry.status)).toEqual(["absent"]);
    expect(await listLessonAttendance(db, second.id)).toEqual([]);
    expect(await listLessonAttendance(db, otherSubject.id)).toEqual([]);
    expect(await listEnrollmentAttendance(db, jan.id)).toEqual([]);

    await setAttendance(db, legacy.id, ann.id, "excused");
    expect((await listLessonAttendance(db, legacy.id))[0].status).toBe("excused");
    await cycleLessonAttendance(db, legacy.id, ann.id);
    expect((await listLessonAttendance(db, legacy.id))[0].status).toBe("present");
  });

  it("deleting a lesson removes its attendance and keeps its grades unlinked", async () => {
    const { schoolClass, math, ann } = await setup();
    const lesson = await createLesson(db, schoolClass.id, "2026-11-30", lessonInput(math.id));
    await setAttendance(db, lesson.id, ann.id, "present");
    const grade = await addGrade(db, ann.id, {
      subjectId: math.id,
      lessonId: lesson.id,
      date: "2026-11-30",
      value: 5,
      modifier: null,
      reason: "kartkówka",
      description: "",
      notifyParents: false,
    });

    await deleteLesson(db, lesson.id);

    expect(await db.attendance.count()).toBe(0);
    expect((await db.grades.get(grade.id))?.lessonId).toBeNull();
    expect(await listLessons(db, schoolClass.id, "2026-11-30")).toEqual([]);
  });
});

describe("grades and behavior", () => {
  const gradeInput = (subjectId: string, overrides = {}) => ({
    subjectId,
    lessonId: null,
    date: "2026-11-30",
    value: 4,
    modifier: "+" as const,
    reason: " sprawdzian ",
    description: "",
    notifyParents: true,
    ...overrides,
  });

  it("stores valid grades, edits them and rejects invalid or cross-class ones", async () => {
    const { schoolClass, math, foreign, ann, jan } = await setup();
    const grade = await addGrade(db, ann.id, gradeInput(math.id));
    await addGrade(db, jan.id, gradeInput(math.id, { value: 2, modifier: null }));

    expect(grade.reason).toBe("sprawdzian");
    await expect(addGrade(db, ann.id, gradeInput(math.id, { value: 6, modifier: "+" }))).rejects.toBeInstanceOf(
      DomainError,
    );
    await expect(addGrade(db, ann.id, gradeInput(foreign.id))).rejects.toBeInstanceOf(DomainError);

    await updateGrade(db, grade.id, gradeInput(math.id, { value: 5, modifier: "-" }));
    const grades = await listClassGrades(db, schoolClass.id);
    expect(grades.map((item) => [item.value, item.modifier]).sort()).toEqual([
      [2, null],
      [5, "-"],
    ]);
  });

  it("stores remarks and praise and rejects empty text", async () => {
    const { ann } = await setup();
    await addBehavior(db, ann.id, { date: "2026-11-30", kind: "praise", text: " Dobra praca " });
    await expect(addBehavior(db, ann.id, { date: "2026-11-30", kind: "remark", text: "  " })).rejects.toBeInstanceOf(
      DomainError,
    );
    expect((await listEnrollmentBehavior(db, ann.id)).map((item) => item.text)).toEqual(["Dobra praca"]);
  });
});

describe("schema upgrade", () => {
  it("keeps Stage 1 records when opening a version 1 database with the current schema", async () => {
    await db.delete();
    const old = new Dexie(name);
    old.version(1).stores({
      settings: "id",
      sessions: "id",
      years: "id, sessionId",
      classes: "id, yearId",
      students: "id",
      enrollments: "id, studentId, classId",
      subjects: "id, classId",
    });
    await old.table("classes").add({ id: "c1", yearId: "y1", name: "1A", archivedAt: null });
    await old.table("subjects").bulkAdd([
      { id: "s1", classId: "c1", name: "Matematyka", archivedAt: null },
      { id: "s2", classId: "c2", name: "matematyka", archivedAt: null },
    ]);
    old.close();

    const result = await openDb(name);
    if (!result.ok) throw result.error;
    db = result.db;

    expect(await db.classes.get("c1")).toMatchObject({ name: "1A" });
    expect(await db.lessons.count()).toBe(0);
    expect(await db.subjectCatalog.toArray()).toEqual([
      { id: "s1", name: "Matematyka", key: "matematyka", archivedAt: null },
    ]);
    expect(await db.subjects.get("s2")).toMatchObject({ catalogId: "s1", classId: "c2" });
  });
});
