export type Weekday = 1 | 2 | 3 | 4 | 5; // Monday–Friday

export interface TimetableSlot {
  id: string;
  classId: string;
  subjectId: string;
  weekday: Weekday;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface Lesson {
  id: string;
  classId: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  topic: string;
  slotId: string | null;
  startedAt?: string; // ISO timestamp for lessons started from a subject
  attendanceRoster?: string[]; // enrollment IDs recorded at start
}

export const ATTENDANCE_STATUSES = ["present", "absent", "late", "excused"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export interface Attendance {
  id: string;
  enrollmentId: string;
  lessonId: string;
  status: AttendanceStatus;
}

export type GradeModifier = "+" | "-";

export interface Grade {
  id: string;
  enrollmentId: string;
  subjectId: string;
  lessonId: string | null;
  date: string;
  value: number; // 1–6
  modifier: GradeModifier | null;
  reason: string;
  description: string;
  notifyParents: boolean;
}

export type BehaviorKind = "remark" | "praise";

export interface BehaviorEntry {
  id: string;
  enrollmentId: string;
  date: string;
  kind: BehaviorKind;
  text: string;
}
