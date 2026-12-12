import type { ValidationResult } from "@/features/school/validation";
import type { AttendanceStatus, Grade, GradeModifier, Weekday } from "./types";
import { ATTENDANCE_STATUSES } from "./types";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const WEEKDAYS: { value: Weekday; label: string }[] = [
  { value: 1, label: "Poniedziałek" },
  { value: 2, label: "Wtorek" },
  { value: 3, label: "Środa" },
  { value: 4, label: "Czwartek" },
  { value: 5, label: "Piątek" },
];

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: "Obecny",
  absent: "Nieobecny",
  late: "Spóźniony",
  excused: "Usprawiedliwiony",
};

const nextMark: Record<AttendanceStatus, AttendanceStatus | null> = {
  present: "absent",
  absent: "late",
  late: null,
  excused: "present",
};

export function nextAttendanceMark(status: AttendanceStatus | null): AttendanceStatus | null {
  return status === null ? "present" : nextMark[status];
}

export function validateTimes(start: string, end: string): ValidationResult<{ start: string; end: string }> {
  if (!TIME_PATTERN.test(start) || !TIME_PATTERN.test(end)) {
    return { ok: false, error: "Podaj godziny w formacie GG:MM." };
  }
  if (end <= start) return { ok: false, error: "Koniec lekcji musi być późniejszy niż jej początek." };
  return { ok: true, value: { start, end } };
}

export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

// Grades 1–6; "+" or "−" only on 1–5, and no "−" on 1. A 6 has no modifier.
export function validateGrade(value: number, modifier: GradeModifier | null): ValidationResult<null> {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    return { ok: false, error: "Ocena musi być liczbą od 1 do 6." };
  }
  if (modifier && (value === 6 || (value === 1 && modifier === "-"))) {
    return { ok: false, error: "Ta ocena nie może mieć takiego znaku (+ lub −)." };
  }
  return { ok: true, value: null };
}

export function formatGrade(grade: Pick<Grade, "value" | "modifier">): string {
  return `${grade.value}${grade.modifier === "-" ? "−" : (grade.modifier ?? "")}`;
}

export function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return (ATTENDANCE_STATUSES as readonly unknown[]).includes(value);
}

export function countAttendance(statuses: AttendanceStatus[]): Record<AttendanceStatus, number> {
  const counts: Record<AttendanceStatus, number> = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const status of statuses) counts[status] += 1;
  return counts;
}

export function groupBy<T, K extends string>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}
