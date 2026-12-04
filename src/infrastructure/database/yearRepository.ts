import { validateYearDates } from "@/features/school/validation";
import type { Enrollment, SchoolClass, SchoolYear, Subject } from "@/features/school/types";
import type { TimetableSlot } from "@/features/diary/types";
import {
  parsePointAmount,
  planTransition,
  validateFinalGrade,
  type YearTransitionStudent,
} from "@/features/year/rules";
import type {
  ConductGrade,
  FinalConduct,
  FinalSubjectGrade,
  PointEntry,
  PromotionChoice,
  PromotionDecision,
} from "@/features/year/types";
import type { Db } from "./db";
import { DomainError } from "./schoolRepository";

const newId = () => crypto.randomUUID();

async function requireEnrollment(db: Db, enrollmentId: string) {
  const enrollment = await db.enrollments.get(enrollmentId);
  if (!enrollment) throw new DomainError("Nie znaleziono ucznia.");
  return enrollment;
}

export async function listClassEnrollmentIds(db: Db, classId: string): Promise<string[]> {
  return (await db.enrollments.where("classId").equals(classId).toArray()).map((item) => item.id);
}

// Final grades

export async function listFinalGrades(db: Db, enrollmentIds: string[]): Promise<FinalSubjectGrade[]> {
  return db.finalGrades.where("enrollmentId").anyOf(enrollmentIds).toArray();
}

// `value` null removes the final grade.
export async function setFinalGrade(
  db: Db,
  enrollmentId: string,
  subjectId: string,
  value: number | null,
): Promise<void> {
  await db.transaction("rw", [db.finalGrades, db.enrollments, db.subjects], async () => {
    const enrollment = await requireEnrollment(db, enrollmentId);
    const existing = await db.finalGrades.where("[enrollmentId+subjectId]").equals([enrollmentId, subjectId]).first();
    if (value === null) {
      if (existing) await db.finalGrades.delete(existing.id);
      return;
    }
    const valid = validateFinalGrade(value);
    if (!valid.ok) throw new DomainError(valid.error);
    const subject = await db.subjects.get(subjectId);
    if (!subject || subject.classId !== enrollment.classId)
      throw new DomainError("Wybrany przedmiot nie należy do tej klasy.");
    if (existing) await db.finalGrades.update(existing.id, { value });
    else await db.finalGrades.add({ id: newId(), enrollmentId, subjectId, value });
  });
}

// Conduct

export async function listFinalConducts(db: Db, enrollmentIds: string[]): Promise<FinalConduct[]> {
  return db.finalConducts.where("enrollmentId").anyOf(enrollmentIds).toArray();
}

export async function setFinalConduct(db: Db, enrollmentId: string, conduct: ConductGrade | null): Promise<void> {
  await db.transaction("rw", [db.finalConducts, db.enrollments], async () => {
    await requireEnrollment(db, enrollmentId);
    const existing = await db.finalConducts.where("enrollmentId").equals(enrollmentId).first();
    if (conduct === null) {
      if (existing) await db.finalConducts.delete(existing.id);
    } else if (existing) await db.finalConducts.update(existing.id, { conduct });
    else await db.finalConducts.add({ id: newId(), enrollmentId, conduct });
  });
}

// Points

export async function listPoints(db: Db, enrollmentIds: string[]): Promise<PointEntry[]> {
  const entries = await db.pointEntries.where("enrollmentId").anyOf(enrollmentIds).toArray();
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export async function addPoints(
  db: Db,
  enrollmentId: string,
  input: { date: string; amount: string; reason: string },
): Promise<PointEntry> {
  const amount = parsePointAmount(input.amount);
  if (!amount.ok) throw new DomainError(amount.error);
  await requireEnrollment(db, enrollmentId);
  const entry: PointEntry = {
    id: newId(),
    enrollmentId,
    date: input.date,
    amount: amount.value,
    reason: input.reason.trim(),
  };
  await db.pointEntries.add(entry);
  return entry;
}

export async function deletePoints(db: Db, id: string): Promise<void> {
  await db.pointEntries.delete(id);
}

// Promotion decisions (record only)

export async function listPromotions(db: Db, enrollmentIds: string[]): Promise<PromotionDecision[]> {
  return db.promotionDecisions.where("enrollmentId").anyOf(enrollmentIds).toArray();
}

export async function setPromotion(db: Db, enrollmentId: string, decision: PromotionChoice | null): Promise<void> {
  await db.transaction("rw", [db.promotionDecisions, db.enrollments], async () => {
    await requireEnrollment(db, enrollmentId);
    const existing = await db.promotionDecisions.where("enrollmentId").equals(enrollmentId).first();
    if (decision === null) {
      if (existing) await db.promotionDecisions.delete(existing.id);
    } else if (existing) await db.promotionDecisions.update(existing.id, { decision });
    else await db.promotionDecisions.add({ id: newId(), enrollmentId, decision });
  });
}

// Next school year

export interface NextYearInput {
  label: string;
  startDate: string;
  endDate: string;
  promotedClassNames: Record<string, string>; // old class id -> new class name for promoted students
  choices: Record<string, "promote" | "repeat" | "leave">; // enrollment id -> choice
  copySubjects: boolean;
  copyTimetable: boolean;
}

// Starts the next school year inside one transaction: the current year is archived, the chosen students get new
// enrollments (same student records, so history stays linked), and nothing from the old year is deleted.
export async function startNextYear(db: Db, input: NextYearInput): Promise<SchoolYear> {
  const label = input.label.trim();
  if (!label) throw new DomainError("Podaj nazwę nowego roku szkolnego.");
  const dates = validateYearDates(input.startDate, input.endDate);
  if (!dates.ok) throw new DomainError(dates.error);

  const tables = [db.settings, db.years, db.classes, db.students, db.enrollments, db.subjects, db.timetableSlots];
  return db.transaction("rw", tables, async () => {
    const settings = await db.settings.get("app");
    const oldYear = settings && (await db.years.get(settings.activeYearId));
    if (!settings || !oldYear) throw new DomainError("Nie znaleziono bieżącego roku szkolnego.");

    const oldClasses = (await db.classes.where("yearId").equals(oldYear.id).toArray()).filter(
      (item) => !item.archivedAt,
    );
    const enrollments = (
      await db.enrollments
        .where("classId")
        .anyOf(oldClasses.map((item) => item.id))
        .toArray()
    ).filter((item) => !item.archivedAt);
    const students: YearTransitionStudent[] = [];
    for (const enrollment of enrollments) {
      const choice = input.choices[enrollment.id];
      if (!choice) throw new DomainError("Wybierz decyzję dla każdego ucznia.");
      students.push({
        enrollmentId: enrollment.id,
        studentId: enrollment.studentId,
        classId: enrollment.classId,
        registerNumber: enrollment.registerNumber,
        choice,
      });
    }

    const plan = planTransition(oldClasses, input.promotedClassNames, students);
    if (!plan.ok) throw new DomainError(plan.error);

    const newYear: SchoolYear = {
      id: newId(),
      sessionId: oldYear.sessionId,
      label,
      startDate: dates.value.start,
      endDate: dates.value.end,
      archivedAt: null,
    };
    await db.years.add(newYear);
    await db.years.update(oldYear.id, { archivedAt: new Date().toISOString() });
    await db.settings.update("app", { activeYearId: newYear.id });

    const classByName = new Map<string, SchoolClass>();
    const sourcesByClass = new Map<string, string[]>();
    for (const item of plan.value) {
      const key = item.className.toLowerCase();
      let created = classByName.get(key);
      if (!created) {
        created = { id: newId(), yearId: newYear.id, name: item.className, archivedAt: null };
        classByName.set(key, created);
        await db.classes.add(created);
      }
      sourcesByClass.set(created.id, [...new Set([...(sourcesByClass.get(created.id) ?? []), item.fromClassId])]);
      const enrollment: Enrollment = {
        id: newId(),
        studentId: item.studentId,
        classId: created.id,
        registerNumber: item.registerNumber,
        archivedAt: null,
      };
      await db.enrollments.add(enrollment);
    }

    if (input.copySubjects) {
      for (const [classId, sources] of sourcesByClass) {
        const idByName = new Map<string, string>();
        for (const [index, sourceId] of sources.entries()) {
          const subjects = (await db.subjects.where("classId").equals(sourceId).toArray()).filter(
            (item) => !item.archivedAt,
          );
          const mapping = new Map<string, string>();
          for (const subject of subjects) {
            let id = idByName.get(subject.name.toLowerCase());
            if (!id) {
              id = newId();
              idByName.set(subject.name.toLowerCase(), id);
              const copy: Subject = { id, classId, name: subject.name, archivedAt: null };
              await db.subjects.add(copy);
            }
            mapping.set(subject.id, id);
          }
          // The timetable comes from the first source class only, so merged classes do not get overlapping lessons.
          if (input.copyTimetable && index === 0) {
            const slots = await db.timetableSlots.where("classId").equals(sourceId).toArray();
            for (const slot of slots) {
              const subjectId = mapping.get(slot.subjectId);
              if (subjectId) {
                const copy: TimetableSlot = { ...slot, id: newId(), classId, subjectId };
                await db.timetableSlots.add(copy);
              }
            }
          }
        }
      }
    }
    return newYear;
  });
}
