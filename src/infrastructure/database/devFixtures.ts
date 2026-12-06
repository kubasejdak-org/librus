import { addSubject } from "./subjectFixtures";
// Development-only fictional sample data. Never include real personal data here.
import type { Db } from "./db";
import { addStudent, createClass, DomainError } from "./schoolRepository";

const STUDENTS: [number, string, string][] = [
  [1, "Przykładowa", "Anna"],
  [2, "Testowy", "Jan"],
  [3, "Fikcyjna", "Maria"],
];

export async function addSampleData(db: Db, yearId: string): Promise<void> {
  try {
    const schoolClass = await createClass(db, yearId, "1A");
    for (const [registerNumber, lastName, firstName] of STUDENTS) {
      await addStudent(db, schoolClass.id, { registerNumber, lastName, firstName });
    }
    for (const subject of ["Matematyka", "Język polski", "Plastyka"]) await addSubject(db, schoolClass.id, subject);
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
  }
}
