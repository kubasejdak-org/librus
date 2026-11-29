export interface Homework {
  id: string;
  classId: string;
  subjectId: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  notifyParents: boolean;
}

// No record means "not done".
export interface HomeworkCompletion {
  id: string;
  homeworkId: string;
  enrollmentId: string;
  done: boolean;
}

export type AssessmentKind = "test" | "quiz";

export interface Assessment {
  id: string;
  classId: string;
  subjectId: string;
  kind: AssessmentKind;
  date: string;
  studyTopics: string;
  notifyParents: boolean;
}

export interface CalendarEvent {
  id: string;
  sessionId: string;
  date: string;
  name: string;
  description: string;
}

export interface ParentContact {
  id: string;
  email: string; // lower-case permitted address
}

export interface StudentContact {
  id: string;
  studentId: string;
  contactId: string;
}

export type MessageKind = "grades" | "homework" | "assessments" | "supplies" | "trip" | "general";

// A record that a message was prepared and handed to the mail client; never a delivery receipt.
export interface MessagePreparation {
  id: string;
  preparedAt: string; // ISO instant
  kind: MessageKind;
  classId: string;
  studentIds: string[];
  to: string[];
  bcc: string[];
  subject: string;
  body: string;
}
