import type { ValidationResult } from "@/features/school/validation";
import { CONDUCT_GRADES, type ConductGrade, type PointEntry } from "./types";

export const FINAL_GRADE_WORDS: Record<number, string> = {
  1: "niedostateczny",
  2: "dopuszczający",
  3: "dostateczny",
  4: "dobry",
  5: "bardzo dobry",
  6: "celujący",
};

export function validateFinalGrade(value: number): ValidationResult<number> {
  return Number.isInteger(value) && value >= 1 && value <= 6
    ? { ok: true, value }
    : { ok: false, error: "Ocena końcowa musi być liczbą od 1 do 6." };
}

export function isConductGrade(value: unknown): value is ConductGrade {
  return (CONDUCT_GRADES as readonly unknown[]).includes(value);
}

export function parsePointAmount(value: string): ValidationResult<number> {
  const trimmed = value.trim().replace("−", "-");
  if (!/^[+-]?\d{1,4}$/.test(trimmed) || Number(trimmed) === 0) {
    return { ok: false, error: "Podaj liczbę całkowitą punktów inną niż 0 (np. 3 lub -2)." };
  }
  return { ok: true, value: Number(trimmed) };
}

export function totalPoints(entries: Pick<PointEntry, "amount">[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export function formatSigned(amount: number): string {
  return amount > 0 ? `+${amount}` : amount < 0 ? `−${Math.abs(amount)}` : "0";
}

export interface YearTransitionStudent {
  enrollmentId: string;
  studentId: string;
  classId: string;
  registerNumber: number;
  choice: "promote" | "repeat" | "leave";
}

export interface PlannedEnrollment {
  studentId: string;
  className: string;
  registerNumber: number;
  fromClassId: string;
}

// Plans the next year's classes and register numbers. A promoted student goes to the class name typed for the old
// class, a repeating student stays in a class with the old name, and a student left out is not carried forward.
// A register number is kept when still free in the new class; otherwise the next free number is used.
export function planTransition(
  classes: { id: string; name: string }[],
  promotedClassNames: Record<string, string>,
  students: YearTransitionStudent[],
): ValidationResult<PlannedEnrollment[]> {
  const planned: PlannedEnrollment[] = [];
  const used = new Map<string, Set<number>>();
  const key = (name: string) => name.trim().toLowerCase();

  const ordered = [...students].sort((a, b) => a.registerNumber - b.registerNumber);
  for (const student of ordered) {
    if (student.choice === "leave") continue;
    const schoolClass = classes.find((item) => item.id === student.classId);
    if (!schoolClass) return { ok: false, error: "Nie znaleziono klasy ucznia." };
    const className = (
      student.choice === "promote" ? (promotedClassNames[schoolClass.id] ?? "") : schoolClass.name
    ).trim();
    if (!className) {
      return { ok: false, error: `Podaj nazwę nowej klasy dla klasy ${schoolClass.name}.` };
    }
    const taken = used.get(key(className)) ?? new Set<number>();
    let number = student.registerNumber;
    while (taken.has(number)) number += 1;
    taken.add(number);
    used.set(key(className), taken);
    planned.push({ studentId: student.studentId, className, registerNumber: number, fromClassId: schoolClass.id });
  }
  return { ok: true, value: planned };
}
