import { toDateString, toTimeString } from "@/features/diary/dates";
import { nextAttendanceMark, timesOverlap, validateGrade, validateTimes } from "@/features/diary/rules";
import type {
  Attendance,
  AttendanceStatus,
  BehaviorEntry,
  BehaviorKind,
  Grade,
  GradeModifier,
  Lesson,
  TimetableSlot,
  Weekday,
} from "@/features/diary/types";
import type { Db } from "./db";
import { DomainError, getClass, listRoster } from "./schoolRepository";

import { requireSubjectInClass } from "./subjectRepository";

const newId = () => crypto.randomUUID();

async function requireEnrollment(db: Db, enrollmentId: string) {
  const enrollment = await db.enrollments.get(enrollmentId);
  if (!enrollment) throw new DomainError("Nie znaleziono ucznia.");
  return enrollment;
}

// Timetable

export interface SlotInput {
  subjectId: string;
  weekday: Weekday;
  startTime: string;
  endTime: string;
}

export async function listSlots(db: Db, classId: string): Promise<TimetableSlot[]> {
  const slots = await db.timetableSlots.where("classId").equals(classId).toArray();
  return slots.sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime));
}

async function checkSlot(db: Db, classId: string, input: SlotInput, previous?: TimetableSlot) {
  const times = validateTimes(input.startTime, input.endTime);
  if (!times.ok) throw new DomainError(times.error);
  await requireSubjectInClass(db, input.subjectId, classId, previous?.subjectId);
  const slots = await db.timetableSlots.where("classId").equals(classId).toArray();
  const clash = slots.some(
    (slot) =>
      slot.id !== previous?.id &&
      slot.weekday === input.weekday &&
      timesOverlap(slot.startTime, slot.endTime, input.startTime, input.endTime),
  );
  if (clash) throw new DomainError("W tym czasie jest już inna lekcja w planie.");
}

export async function addSlot(db: Db, classId: string, input: SlotInput): Promise<TimetableSlot> {
  return db.transaction("rw", [db.timetableSlots, db.subjects, db.subjectCatalog], async () => {
    await checkSlot(db, classId, input);
    const slot: TimetableSlot = { id: newId(), classId, ...input };
    await db.timetableSlots.add(slot);
    return slot;
  });
}

export async function updateSlot(db: Db, slotId: string, input: SlotInput): Promise<void> {
  await db.transaction("rw", [db.timetableSlots, db.subjects, db.subjectCatalog], async () => {
    const slot = await db.timetableSlots.get(slotId);
    if (!slot) throw new DomainError("Nie znaleziono lekcji w planie.");
    await checkSlot(db, slot.classId, input, slot);
    await db.timetableSlots.update(slotId, input);
  });
}

export async function deleteSlot(db: Db, slotId: string): Promise<void> {
  await db.timetableSlots.delete(slotId);
}

// Lessons

export interface LessonInput {
  subjectId: string;
  startTime: string;
  endTime: string;
  topic: string;
}

export async function listLessons(db: Db, classId: string, date: string): Promise<Lesson[]> {
  const lessons = await db.lessons.where("[classId+date]").equals([classId, date]).toArray();
  return lessons.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export async function getLesson(db: Db, id: string) {
  return db.lessons.get(id);
}

export async function listSubjectsWithLessons(db: Db, classId: string): Promise<Set<string>> {
  const lessons = await db.lessons.where("classId").equals(classId).toArray();
  return new Set(lessons.map((lesson) => lesson.subjectId));
}

export async function listSubjectLessons(db: Db, classId: string, subjectId: string): Promise<Lesson[]> {
  const lessons = await db.lessons.where("[classId+subjectId]").equals([classId, subjectId]).toArray();
  const start = (lesson: Lesson) => Date.parse(lesson.startedAt ?? `${lesson.date}T${lesson.startTime}`) || 0;
  return lessons.sort((a, b) => start(b) - start(a));
}

export async function startLesson(db: Db, classId: string, subjectId: string, started = new Date()): Promise<Lesson> {
  const startedAt = started.toISOString();
  return db.transaction(
    "rw",
    [db.lessons, db.classes, db.subjects, db.subjectCatalog, db.enrollments, db.students],
    async () => {
      if (!(await getClass(db, classId))) throw new DomainError("Nie znaleziono klasy.");
      await requireSubjectInClass(db, subjectId, classId);
      const roster = await listRoster(db, classId);
      const lesson: Lesson = {
        id: newId(),
        classId,
        subjectId,
        date: toDateString(started),
        startTime: toTimeString(started),
        endTime: "",
        startedAt,
        attendanceRoster: roster.map((entry) => entry.enrollment.id),
        slotId: null,
        topic: "",
      };
      await db.lessons.add(lesson);
      return lesson;
    },
  );
}

export async function createLesson(
  db: Db,
  classId: string,
  date: string,
  input: LessonInput,
  slotId: string | null = null,
): Promise<Lesson> {
  return db.transaction("rw", [db.lessons, db.subjects, db.subjectCatalog], async () => {
    const times = validateTimes(input.startTime, input.endTime);
    if (!times.ok) throw new DomainError(times.error);
    await requireSubjectInClass(db, input.subjectId, classId);
    const lesson: Lesson = { id: newId(), classId, date, slotId, ...input, topic: input.topic.trim() };
    await db.lessons.add(lesson);
    return lesson;
  });
}

export async function updateLesson(db: Db, lessonId: string, input: LessonInput): Promise<void> {
  await db.transaction("rw", [db.lessons, db.subjects, db.subjectCatalog], async () => {
    const lesson = await db.lessons.get(lessonId);
    if (!lesson) throw new DomainError("Nie znaleziono lekcji.");
    if (lesson.startedAt) {
      await db.lessons.update(lessonId, { topic: input.topic.trim() });
      return;
    }
    const times = validateTimes(input.startTime, input.endTime);
    if (!times.ok) throw new DomainError(times.error);
    await requireSubjectInClass(db, input.subjectId, lesson.classId, lesson.subjectId);
    await db.lessons.update(lessonId, { ...input, topic: input.topic.trim() });
  });
}

// Deleting a lesson removes its attendance; grades entered during it are kept without the lesson link.
export async function deleteLesson(db: Db, lessonId: string): Promise<void> {
  await db.transaction("rw", [db.lessons, db.attendance, db.grades], async () => {
    await db.attendance.where("lessonId").equals(lessonId).delete();
    await db.grades.filter((grade) => grade.lessonId === lessonId).modify({ lessonId: null });
    await db.lessons.delete(lessonId);
  });
}

// Attendance

export async function listLessonAttendance(db: Db, lessonId: string): Promise<Attendance[]> {
  return db.attendance.where("lessonId").equals(lessonId).toArray();
}

export async function listAttendanceForLessons(db: Db, lessonIds: string[]): Promise<Attendance[]> {
  return db.attendance.where("lessonId").anyOf(lessonIds).toArray();
}

export async function listEnrollmentAttendance(db: Db, enrollmentId: string): Promise<Attendance[]> {
  return db.attendance.where("enrollmentId").equals(enrollmentId).toArray();
}

async function updateAttendance(
  db: Db,
  lessonId: string,
  enrollmentId: string,
  change: (previous: AttendanceStatus | null) => AttendanceStatus | null,
): Promise<void> {
  await db.transaction("rw", [db.attendance, db.lessons, db.enrollments], async () => {
    const lesson = await db.lessons.get(lessonId);
    const enrollment = await requireEnrollment(db, enrollmentId);
    if (!lesson || lesson.classId !== enrollment.classId)
      throw new DomainError("Uczeń nie należy do klasy tej lekcji.");
    if (lesson.attendanceRoster && !lesson.attendanceRoster.includes(enrollmentId))
      throw new DomainError("Ucznia nie ma na liście tej lekcji.");
    const existing = await db.attendance.where("[enrollmentId+lessonId]").equals([enrollmentId, lessonId]).first();
    const status = change(existing?.status ?? null);
    if (status === null) {
      if (existing) await db.attendance.delete(existing.id);
    } else if (existing) await db.attendance.update(existing.id, { status });
    else await db.attendance.add({ id: newId(), enrollmentId, lessonId, status });
  });
}

export function cycleLessonAttendance(db: Db, lessonId: string, enrollmentId: string): Promise<void> {
  return updateAttendance(db, lessonId, enrollmentId, nextAttendanceMark);
}

export async function setAttendance(
  db: Db,
  lessonId: string,
  enrollmentId: string,
  status: AttendanceStatus,
): Promise<void> {
  await updateAttendance(db, lessonId, enrollmentId, () => status);
}

export async function clearAttendance(db: Db, lessonId: string, enrollmentId: string): Promise<void> {
  await db.attendance.where("[enrollmentId+lessonId]").equals([enrollmentId, lessonId]).delete();
}

// Grades

export interface GradeInput {
  subjectId: string;
  lessonId: string | null;
  date: string;
  value: number;
  modifier: GradeModifier | null;
  reason: string;
  description: string;
  notifyParents: boolean;
}

async function checkGrade(db: Db, enrollmentId: string, input: GradeInput, previousSubject?: string) {
  const valid = validateGrade(input.value, input.modifier);
  if (!valid.ok) throw new DomainError(valid.error);
  const enrollment = await requireEnrollment(db, enrollmentId);
  await requireSubjectInClass(db, input.subjectId, enrollment.classId, previousSubject);
  if (input.lessonId) {
    const lesson = await db.lessons.get(input.lessonId);
    if (!lesson || lesson.classId !== enrollment.classId)
      throw new DomainError("Wybrana lekcja nie należy do tej klasy.");
  }
}

export async function addGrade(db: Db, enrollmentId: string, input: GradeInput): Promise<Grade> {
  return db.transaction("rw", [db.grades, db.enrollments, db.subjects, db.subjectCatalog, db.lessons], async () => {
    await checkGrade(db, enrollmentId, input);
    const grade: Grade = {
      id: newId(),
      enrollmentId,
      ...input,
      reason: input.reason.trim(),
      description: input.description.trim(),
    };
    await db.grades.add(grade);
    return grade;
  });
}

export async function updateGrade(db: Db, gradeId: string, input: GradeInput): Promise<void> {
  await db.transaction("rw", [db.grades, db.enrollments, db.subjects, db.subjectCatalog, db.lessons], async () => {
    const grade = await db.grades.get(gradeId);
    if (!grade) throw new DomainError("Nie znaleziono oceny.");
    await checkGrade(db, grade.enrollmentId, input, grade.subjectId);
    await db.grades.update(gradeId, { ...input, reason: input.reason.trim(), description: input.description.trim() });
  });
}

export async function deleteGrade(db: Db, gradeId: string): Promise<void> {
  await db.grades.delete(gradeId);
}

export async function listEnrollmentGrades(db: Db, enrollmentId: string): Promise<Grade[]> {
  const grades = await db.grades.where("enrollmentId").equals(enrollmentId).toArray();
  return grades.sort((a, b) => a.date.localeCompare(b.date));
}

export async function listClassGrades(db: Db, classId: string): Promise<Grade[]> {
  const enrollments = await db.enrollments.where("classId").equals(classId).toArray();
  const grades = await db.grades
    .where("enrollmentId")
    .anyOf(enrollments.map((item) => item.id))
    .toArray();
  return grades.sort((a, b) => a.date.localeCompare(b.date));
}

// Remarks and praise

export interface BehaviorInput {
  date: string;
  kind: BehaviorKind;
  text: string;
}

function checkBehavior(input: BehaviorInput) {
  if (!input.text.trim()) throw new DomainError("Wpisz treść uwagi lub pochwały.");
}

export async function addBehavior(db: Db, enrollmentId: string, input: BehaviorInput): Promise<BehaviorEntry> {
  checkBehavior(input);
  return db.transaction("rw", [db.behaviorEntries, db.enrollments], async () => {
    await requireEnrollment(db, enrollmentId);
    const entry: BehaviorEntry = { id: newId(), enrollmentId, ...input, text: input.text.trim() };
    await db.behaviorEntries.add(entry);
    return entry;
  });
}

export async function updateBehavior(db: Db, id: string, input: BehaviorInput): Promise<void> {
  checkBehavior(input);
  if (!(await db.behaviorEntries.get(id))) throw new DomainError("Nie znaleziono wpisu.");
  await db.behaviorEntries.update(id, { ...input, text: input.text.trim() });
}

export async function deleteBehavior(db: Db, id: string): Promise<void> {
  await db.behaviorEntries.delete(id);
}

export async function listEnrollmentBehavior(db: Db, enrollmentId: string): Promise<BehaviorEntry[]> {
  const entries = await db.behaviorEntries.where("enrollmentId").equals(enrollmentId).toArray();
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export async function listClassBehaviorForDate(db: Db, classId: string, date: string): Promise<BehaviorEntry[]> {
  const enrollments = await db.enrollments.where("classId").equals(classId).toArray();
  const ids = new Set(enrollments.map((item) => item.id));
  const entries = await db.behaviorEntries.where("date").equals(date).toArray();
  return entries.filter((entry) => ids.has(entry.enrollmentId));
}

export async function listClassGradesForDate(db: Db, classId: string, date: string): Promise<Grade[]> {
  const enrollments = await db.enrollments.where("classId").equals(classId).toArray();
  const ids = new Set(enrollments.map((item) => item.id));
  const grades = await db.grades.where("date").equals(date).toArray();
  return grades.filter((grade) => ids.has(grade.enrollmentId));
}
