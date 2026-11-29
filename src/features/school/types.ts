export interface SchoolSession {
  id: string;
  name: string;
  createdAt: string;
  archivedAt: string | null;
}

export interface SchoolYear {
  id: string;
  sessionId: string;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  archivedAt: string | null;
}

export interface SchoolClass {
  id: string;
  yearId: string;
  name: string;
  archivedAt: string | null;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  archivedAt: string | null;
}

export interface Enrollment {
  id: string;
  studentId: string;
  classId: string;
  registerNumber: number;
  archivedAt: string | null;
}

export interface Subject {
  id: string;
  classId: string;
  name: string;
  archivedAt: string | null;
}

export interface PinHash {
  salt: string;
  hash: string;
  iterations: number;
}

export interface Settings {
  id: "app";
  userPin: PinHash | null;
  parentPin: PinHash | null;
  activeSessionId: string;
  activeYearId: string;
  lastBackupAt: string | null;
}

export interface RosterEntry {
  enrollment: Enrollment;
  student: Student;
}
