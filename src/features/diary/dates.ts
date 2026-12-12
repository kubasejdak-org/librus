import type { Lesson } from "./types";

// Calendar dates are local `YYYY-MM-DD` strings; they are never converted through UTC.
const pad = (value: number) => String(value).padStart(2, "0");

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toTimeString(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatLessonStart(lesson: Lesson): string {
  const seconds = lesson.startedAt ? `:${lesson.startedAt.slice(17, 19)}` : "";
  return `${formatDatePl(lesson.date)}, ${lesson.startTime}${seconds}`;
}

export function parseDateString(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(value: string, days: number): string {
  const date = parseDateString(value);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

// 1 = Monday … 7 = Sunday.
export function weekdayOf(value: string): number {
  const day = parseDateString(value).getDay();
  return day === 0 ? 7 : day;
}

export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateString(parseDateString(value)) === value;
}

export function formatDatePl(value: string): string {
  return parseDateString(value).toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
