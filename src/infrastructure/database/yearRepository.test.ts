import { addSubject } from "./subjectFixtures";
import { listSubjects } from "./subjectRepository";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "./db";
import { addGrade, addSlot, createLesson, setAttendance } from "./diaryRepository";
import { addStudent, createClass, DomainError, ensureInitialData, listClasses, listRoster } from "./schoolRepository";
import {
  addPoints,
  deletePoints,
  listFinalConducts,
  listFinalGrades,
  listPoints,
  listPromotions,
  setFinalConduct,
  setFinalGrade,
  setPromotion,
  startNextYear,
} from "./yearRepository";

let db: Db;

beforeEach(() => {
  db = createDb(`librus-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

async function setup() {
  const settings = await ensureInitialData(db);
  const schoolClass = await createClass(db, settings.activeYearId, "1A");
  const math = await addSubject(db, schoolClass.id, "Matematyka");
  const art = await addSubject(db, schoolClass.id, "Plastyka");
  const foreignClass = await createClass(db, settings.activeYearId, "1B");
  const foreign = await addSubject(db, foreignClass.id, "Muzyka");
  const ann = await addStudent(db, schoolClass.id, { registerNumber: 1, lastName: "A", firstName: "Anna" });
  const jan = await addStudent(db, schoolClass.id, { registerNumber: 2, lastName: "B", firstName: "Jan" });
  const ola = await addStudent(db, schoolClass.id, { registerNumber: 3, lastName: "C", firstName: "Ola" });
  return { settings, schoolClass, math, art, foreign, ann: ann.enrollment, jan: jan.enrollment, ola: ola.enrollment };
}

describe("final grades, conduct, points and decisions", () => {
  it("sets, changes and removes a final grade and rejects invalid or foreign subjects", async () => {
    const { math, foreign, ann } = await setup();
    await setFinalGrade(db, ann.id, math.id, 4);
    await setFinalGrade(db, ann.id, math.id, 5);
    expect((await listFinalGrades(db, [ann.id])).map((item) => item.value)).toEqual([5]);
    await expect(setFinalGrade(db, ann.id, math.id, 7)).rejects.toBeInstanceOf(DomainError);
    await expect(setFinalGrade(db, ann.id, foreign.id, 3)).rejects.toBeInstanceOf(DomainError);
    await setFinalGrade(db, ann.id, math.id, null);
    expect(await listFinalGrades(db, [ann.id])).toEqual([]);
  });

  it("keeps one conduct and one promotion decision per student", async () => {
    const { ann } = await setup();
    await setFinalConduct(db, ann.id, "dobre");
    await setFinalConduct(db, ann.id, "wzorowe");
    await setPromotion(db, ann.id, "promote");
    await setPromotion(db, ann.id, "repeat");
    expect((await listFinalConducts(db, [ann.id])).map((item) => item.conduct)).toEqual(["wzorowe"]);
    expect((await listPromotions(db, [ann.id])).map((item) => item.decision)).toEqual(["repeat"]);
    await setFinalConduct(db, ann.id, null);
    await setPromotion(db, ann.id, null);
    expect(await listFinalConducts(db, [ann.id])).toEqual([]);
    expect(await listPromotions(db, [ann.id])).toEqual([]);
  });

  it("adds and removes signed point entries", async () => {
    const { ann } = await setup();
    await addPoints(db, ann.id, { date: "2026-06-01", amount: "5", reason: " praca " });
    await addPoints(db, ann.id, { date: "2026-06-02", amount: "-2", reason: "" });
    await expect(addPoints(db, ann.id, { date: "2026-06-02", amount: "0", reason: "" })).rejects.toBeInstanceOf(
      DomainError,
    );
    const entries = await listPoints(db, [ann.id]);
    expect(entries.map((item) => item.amount)).toEqual([5, -2]);
    expect(entries[0].reason).toBe("praca");
    await deletePoints(db, entries[0].id);
    expect((await listPoints(db, [ann.id])).map((item) => item.amount)).toEqual([-2]);
  });
});

describe("startNextYear", () => {
  const next = {
    label: "Rok szkolny 2027/2028",
    startDate: "2027-09-01",
    endDate: "2028-06-30",
  };

  it("archives the old year, moves chosen students and preserves all history", async () => {
    const { settings, schoolClass, math, ann, jan, ola } = await setup();
    await addSlot(db, schoolClass.id, { subjectId: math.id, weekday: 1, startTime: "08:00", endTime: "08:45" });
    const lesson = await createLesson(db, schoolClass.id, "2026-11-30", {
      subjectId: math.id,
      startTime: "08:00",
      endTime: "08:45",
      topic: "T",
    });
    await setAttendance(db, lesson.id, ann.id, "present");
    await addGrade(db, ann.id, {
      subjectId: math.id,
      lessonId: null,
      date: "2026-11-30",
      value: 5,
      modifier: null,
      reason: "",
      description: "",
      notifyParents: false,
    });
    await setFinalGrade(db, ann.id, math.id, 5);

    const year = await startNextYear(db, {
      ...next,
      promotedClassNames: { [schoolClass.id]: "2A" },
      choices: { [ann.id]: "promote", [jan.id]: "repeat", [ola.id]: "leave" },
      copySubjects: true,
      copyTimetable: true,
    });

    expect((await db.settings.get("app"))?.activeYearId).toBe(year.id);
    expect((await db.years.get(settings.activeYearId))?.archivedAt).not.toBeNull();
    expect((await listClasses(db, year.id)).map((item) => item.name)).toEqual(["1A", "2A"]);

    const classes = await listClasses(db, year.id);
    const promoted = await listRoster(db, classes.find((item) => item.name === "2A")!.id);
    const repeating = await listRoster(db, classes.find((item) => item.name === "1A")!.id);
    expect(promoted.map((entry) => entry.student.id)).toEqual([ann.studentId]);
    expect(repeating.map((entry) => entry.student.id)).toEqual([jan.studentId]);
    expect(promoted[0].enrollment.id).not.toBe(ann.id);

    expect((await listSubjects(db, classes[1].id)).map((item) => item.name)).toEqual(["Matematyka", "Plastyka"]);
    const copiedSlots = await db.timetableSlots.where("classId").equals(classes[1].id).toArray();
    expect(copiedSlots).toHaveLength(1);
    expect((await db.subjects.get(copiedSlots[0].subjectId))?.classId).toBe(classes[1].id);

    // Old records stay linked to the old enrollment and class.
    expect(await db.attendance.count()).toBe(1);
    expect(await db.grades.count()).toBe(1);
    expect(await listFinalGrades(db, [ann.id])).toHaveLength(1);
    expect(await db.enrollments.get(ann.id)).toBeDefined();
    expect(await db.classes.get(schoolClass.id)).toBeDefined();
    expect(await db.students.count()).toBe(3);
  });

  it("copies nothing extra when subjects are not copied and rejects missing decisions or names", async () => {
    const { schoolClass, ann, jan, ola } = await setup();
    const choices = { [ann.id]: "promote", [jan.id]: "repeat", [ola.id]: "repeat" } as const;
    await expect(
      startNextYear(db, { ...next, promotedClassNames: {}, choices, copySubjects: false, copyTimetable: false }),
    ).rejects.toBeInstanceOf(DomainError);
    await expect(
      startNextYear(db, {
        ...next,
        promotedClassNames: { [schoolClass.id]: "2A" },
        choices: { [ann.id]: "promote" },
        copySubjects: false,
        copyTimetable: false,
      }),
    ).rejects.toBeInstanceOf(DomainError);
    await expect(
      startNextYear(db, {
        ...next,
        endDate: "2027-01-01",
        promotedClassNames: { [schoolClass.id]: "2A" },
        choices,
        copySubjects: false,
        copyTimetable: false,
      }),
    ).rejects.toBeInstanceOf(DomainError);
    // Failed attempts must leave the current year active and unarchived.
    const settings = (await db.settings.get("app"))!;
    expect((await db.years.get(settings.activeYearId))?.archivedAt).toBeNull();
    expect(await db.years.count()).toBe(1);

    const year = await startNextYear(db, {
      ...next,
      promotedClassNames: { [schoolClass.id]: "2A" },
      choices,
      copySubjects: false,
      copyTimetable: false,
    });
    const classes = await listClasses(db, year.id);
    expect(await listSubjects(db, classes[0].id)).toEqual([]);
  });
});
