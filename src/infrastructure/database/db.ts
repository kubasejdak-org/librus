import type {
  Assessment,
  CalendarEvent,
  Homework,
  HomeworkCompletion,
  MessagePreparation,
  ParentContact,
  StudentContact,
} from "@/features/organization/types";
import type { FinalConduct, FinalSubjectGrade, PointEntry, PromotionDecision } from "@/features/year/types";
import type { Attendance, BehaviorEntry, Grade, Lesson, TimetableSlot } from "@/features/diary/types";
import Dexie, { type EntityTable } from "dexie";
import type {
  CatalogSubject,
  Enrollment,
  SchoolClass,
  SchoolSession,
  SchoolYear,
  Settings,
  Student,
  Subject,
} from "@/features/school/types";

import { liftClassSubjects } from "./subjectMigration";

export const DB_NAME = "librus";

// Dexie schema versions are independent of Git versions. Add a new `db.version(n)` with an `upgrade` for every change;
// never edit a released version.
export function createDb(name: string = DB_NAME) {
  const db = new Dexie(name) as Dexie & {
    settings: EntityTable<Settings, "id">;
    sessions: EntityTable<SchoolSession, "id">;
    years: EntityTable<SchoolYear, "id">;
    classes: EntityTable<SchoolClass, "id">;
    students: EntityTable<Student, "id">;
    enrollments: EntityTable<Enrollment, "id">;
    subjects: EntityTable<Subject, "id">;
    subjectCatalog: EntityTable<CatalogSubject, "id">;
    timetableSlots: EntityTable<TimetableSlot, "id">;
    lessons: EntityTable<Lesson, "id">;
    attendance: EntityTable<Attendance, "id">;
    grades: EntityTable<Grade, "id">;
    behaviorEntries: EntityTable<BehaviorEntry, "id">;
    homework: EntityTable<Homework, "id">;
    homeworkCompletions: EntityTable<HomeworkCompletion, "id">;
    assessments: EntityTable<Assessment, "id">;
    calendarEvents: EntityTable<CalendarEvent, "id">;
    parentContacts: EntityTable<ParentContact, "id">;
    studentContacts: EntityTable<StudentContact, "id">;
    messagePreparations: EntityTable<MessagePreparation, "id">;
    finalGrades: EntityTable<FinalSubjectGrade, "id">;
    finalConducts: EntityTable<FinalConduct, "id">;
    pointEntries: EntityTable<PointEntry, "id">;
    promotionDecisions: EntityTable<PromotionDecision, "id">;
  };
  db.version(1).stores({
    settings: "id",
    sessions: "id",
    years: "id, sessionId",
    classes: "id, yearId",
    students: "id",
    enrollments: "id, studentId, classId",
    subjects: "id, classId",
  });
  // v2 (Stage 2) only adds tables, so no data migration is needed.
  db.version(2).stores({
    timetableSlots: "id, classId",
    lessons: "id, classId, [classId+date]",
    attendance: "id, lessonId, enrollmentId, &[enrollmentId+lessonId]",
    grades: "id, enrollmentId, subjectId, date",
    behaviorEntries: "id, enrollmentId, date",
  });
  // v3 (Stage 3) only adds tables.
  db.version(3).stores({
    homework: "id, classId, dueDate",
    homeworkCompletions: "id, homeworkId, enrollmentId, &[homeworkId+enrollmentId]",
    assessments: "id, classId, date",
    calendarEvents: "id, sessionId, date",
    parentContacts: "id, &email",
    studentContacts: "id, studentId, contactId, &[studentId+contactId]",
    messagePreparations: "id, preparedAt",
  });
  // v4 (Stage 4) only adds tables.
  db.version(4).stores({
    finalGrades: "id, enrollmentId, &[enrollmentId+subjectId]",
    finalConducts: "id, &enrollmentId",
    pointEntries: "id, enrollmentId",
    promotionDecisions: "id, &enrollmentId",
  });
  db.version(5)
    .stores({
      subjects: "id, classId, [classId+catalogId]",
      subjectCatalog: "id, &key",
    })
    .upgrade(async (transaction) => {
      const subjects = transaction.table<Subject, string>("subjects");
      const { catalog, assignments } = liftClassSubjects(await subjects.toArray());
      await transaction.table<CatalogSubject, string>("subjectCatalog").bulkAdd(catalog);
      await subjects.bulkPut(assignments);
    });
  db.version(6).stores({
    lessons: "id, classId, [classId+date], [classId+subjectId]",
  });
  return db;
}

export type Db = ReturnType<typeof createDb>;

export type OpenResult = { ok: true; db: Db } | { ok: false; error: unknown };

// A failed open (including a failed upgrade) leaves existing data untouched and is reported, never "fixed" by a reset.
export async function openDb(name: string = DB_NAME): Promise<OpenResult> {
  const db = createDb(name);
  try {
    await db.open();
    return { ok: true, db };
  } catch (error) {
    db.close();
    return { ok: false, error };
  }
}
