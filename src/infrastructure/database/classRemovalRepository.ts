import type { Db } from "./db";
import { getClass, DomainError } from "./schoolRepository";

export async function deleteClass(db: Db, classId: string): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    if (!(await getClass(db, classId))) throw new DomainError("Nie znaleziono klasy.");

    const [enrollments, lessonIds, homeworkIds] = await Promise.all([
      db.enrollments.where("classId").equals(classId).toArray(),
      db.lessons.where("classId").equals(classId).primaryKeys(),
      db.homework.where("classId").equals(classId).primaryKeys(),
    ]);
    const enrollmentIds = enrollments.map((entry) => entry.id);
    const studentIds = [...new Set(enrollments.map((entry) => entry.studentId))];
    const otherEnrollments = await db.enrollments.where("studentId").anyOf(studentIds).toArray();
    const retainedStudents = new Set(
      otherEnrollments.filter((entry) => entry.classId !== classId).map((entry) => entry.studentId),
    );
    const removedStudents = studentIds.filter((id) => !retainedStudents.has(id));

    await Promise.all([
      db.attendance.where("enrollmentId").anyOf(enrollmentIds).or("lessonId").anyOf(lessonIds).delete(),
      db.grades.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.behaviorEntries.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.homeworkCompletions.where("enrollmentId").anyOf(enrollmentIds).or("homeworkId").anyOf(homeworkIds).delete(),
      db.finalGrades.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.finalConducts.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.pointEntries.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.promotionDecisions.where("enrollmentId").anyOf(enrollmentIds).delete(),
      db.messagePreparations.filter((entry) => entry.classId === classId).delete(),
      db.assessments.where("classId").equals(classId).delete(),
      db.timetableSlots.where("classId").equals(classId).delete(),
      db.subjects.where("classId").equals(classId).delete(),
      db.lessons.bulkDelete(lessonIds),
      db.homework.bulkDelete(homeworkIds),
      db.enrollments.bulkDelete(enrollmentIds),
      db.studentContacts.where("studentId").anyOf(removedStudents).delete(),
      db.students.bulkDelete(removedStudents),
      db.classes.delete(classId),
    ]);
  });
}
