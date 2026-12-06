import { isValidEmail, normalizeEmail } from "@/features/messaging/mailto";
import type {
  Assessment,
  AssessmentKind,
  CalendarEvent,
  Homework,
  HomeworkCompletion,
  MessagePreparation,
  ParentContact,
  StudentContact,
} from "@/features/organization/types";
import { isValidDateString } from "@/features/diary/dates";
import type { Db } from "./db";
import { DomainError, getClass } from "./schoolRepository";

import { requireSubjectInClass } from "./subjectRepository";

const newId = () => crypto.randomUUID();

function requireDate(date: string) {
  if (!isValidDateString(date)) throw new DomainError("Podaj poprawną datę.");
}

// Homework

export interface HomeworkInput {
  subjectId: string;
  description: string;
  dueDate: string;
  notifyParents: boolean;
}

async function checkHomework(db: Db, classId: string, input: HomeworkInput, previousSubject?: string) {
  if (!input.description.trim()) throw new DomainError("Wpisz opis pracy domowej.");
  requireDate(input.dueDate);
  await requireSubjectInClass(db, input.subjectId, classId, previousSubject);
}

export async function listHomework(db: Db, classId: string): Promise<Homework[]> {
  const items = await db.homework.where("classId").equals(classId).toArray();
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export async function addHomework(db: Db, classId: string, input: HomeworkInput): Promise<Homework> {
  return db.transaction("rw", [db.homework, db.subjects, db.subjectCatalog], async () => {
    await checkHomework(db, classId, input);
    const item: Homework = { id: newId(), classId, ...input, description: input.description.trim() };
    await db.homework.add(item);
    return item;
  });
}

export async function updateHomework(db: Db, id: string, input: HomeworkInput): Promise<void> {
  await db.transaction("rw", [db.homework, db.subjects, db.subjectCatalog], async () => {
    const item = await db.homework.get(id);
    if (!item) throw new DomainError("Nie znaleziono pracy domowej.");
    await checkHomework(db, item.classId, input, item.subjectId);
    await db.homework.update(id, { ...input, description: input.description.trim() });
  });
}

export async function deleteHomework(db: Db, id: string): Promise<void> {
  await db.transaction("rw", [db.homework, db.homeworkCompletions], async () => {
    await db.homeworkCompletions.where("homeworkId").equals(id).delete();
    await db.homework.delete(id);
  });
}

export async function listCompletions(db: Db, homeworkIds: string[]): Promise<HomeworkCompletion[]> {
  return db.homeworkCompletions.where("homeworkId").anyOf(homeworkIds).toArray();
}

export async function setHomeworkDone(db: Db, homeworkId: string, enrollmentId: string, done: boolean): Promise<void> {
  await db.transaction("rw", [db.homeworkCompletions, db.homework, db.enrollments], async () => {
    const homework = await db.homework.get(homeworkId);
    const enrollment = await db.enrollments.get(enrollmentId);
    if (!homework || !enrollment || homework.classId !== enrollment.classId) {
      throw new DomainError("Uczeń nie należy do klasy tej pracy domowej.");
    }
    const existing = await db.homeworkCompletions
      .where("[homeworkId+enrollmentId]")
      .equals([homeworkId, enrollmentId])
      .first();
    if (existing) await db.homeworkCompletions.update(existing.id, { done });
    else await db.homeworkCompletions.add({ id: newId(), homeworkId, enrollmentId, done });
  });
}

// Assessments

export interface AssessmentInput {
  subjectId: string;
  kind: AssessmentKind;
  date: string;
  studyTopics: string;
  notifyParents: boolean;
}

async function checkAssessment(db: Db, classId: string, input: AssessmentInput, previousSubject?: string) {
  requireDate(input.date);
  await requireSubjectInClass(db, input.subjectId, classId, previousSubject);
}

export async function listAssessments(db: Db, classId: string): Promise<Assessment[]> {
  const items = await db.assessments.where("classId").equals(classId).toArray();
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export async function listAssessmentsForClasses(db: Db, classIds: string[]): Promise<Assessment[]> {
  return db.assessments.where("classId").anyOf(classIds).toArray();
}

export async function addAssessment(db: Db, classId: string, input: AssessmentInput): Promise<Assessment> {
  return db.transaction("rw", [db.assessments, db.subjects, db.subjectCatalog], async () => {
    await checkAssessment(db, classId, input);
    const item: Assessment = { id: newId(), classId, ...input, studyTopics: input.studyTopics.trim() };
    await db.assessments.add(item);
    return item;
  });
}

export async function updateAssessment(db: Db, id: string, input: AssessmentInput): Promise<void> {
  await db.transaction("rw", [db.assessments, db.subjects, db.subjectCatalog], async () => {
    const item = await db.assessments.get(id);
    if (!item) throw new DomainError("Nie znaleziono zapowiedzi.");
    await checkAssessment(db, item.classId, input, item.subjectId);
    await db.assessments.update(id, { ...input, studyTopics: input.studyTopics.trim() });
  });
}

export async function deleteAssessment(db: Db, id: string): Promise<void> {
  await db.assessments.delete(id);
}

// Calendar events

export interface EventInput {
  date: string;
  name: string;
  description: string;
}

function checkEvent(input: EventInput) {
  requireDate(input.date);
  if (!input.name.trim()) throw new DomainError("Podaj nazwę wydarzenia.");
}

export async function listEventsInRange(db: Db, sessionId: string, from: string, to: string): Promise<CalendarEvent[]> {
  const events = await db.calendarEvents.where("date").between(from, to, true, true).toArray();
  return events.filter((event) => event.sessionId === sessionId);
}

export async function addEvent(db: Db, sessionId: string, input: EventInput): Promise<CalendarEvent> {
  checkEvent(input);
  return db.transaction("rw", [db.sessions, db.calendarEvents], async () => {
    if (!(await db.sessions.get(sessionId))) throw new DomainError("Nie znaleziono szkoły.");
    const event: CalendarEvent = {
      id: newId(),
      sessionId,
      ...input,
      name: input.name.trim(),
      description: input.description.trim(),
    };
    await db.calendarEvents.add(event);
    return event;
  });
}

export async function updateEvent(db: Db, id: string, input: EventInput): Promise<void> {
  checkEvent(input);
  if (!(await db.calendarEvents.get(id))) throw new DomainError("Nie znaleziono wydarzenia.");
  await db.calendarEvents.update(id, { ...input, name: input.name.trim(), description: input.description.trim() });
}

export async function deleteEvent(db: Db, id: string): Promise<void> {
  await db.calendarEvents.delete(id);
}

// Parent contacts (permitted addresses) and student mappings

export async function listContacts(db: Db): Promise<ParentContact[]> {
  return (await db.parentContacts.toArray()).sort((a, b) => a.email.localeCompare(b.email));
}

export async function addContact(db: Db, email: string): Promise<ParentContact> {
  if (!isValidEmail(email)) throw new DomainError("Podaj poprawny adres e-mail.");
  const normalized = normalizeEmail(email);
  return db.transaction("rw", db.parentContacts, async () => {
    if (await db.parentContacts.where("email").equals(normalized).first()) {
      throw new DomainError("Ten adres jest już na liście.");
    }
    const contact: ParentContact = { id: newId(), email: normalized };
    await db.parentContacts.add(contact);
    return contact;
  });
}

export async function deleteContact(db: Db, id: string): Promise<void> {
  await db.transaction("rw", [db.parentContacts, db.studentContacts], async () => {
    await db.studentContacts.where("contactId").equals(id).delete();
    await db.parentContacts.delete(id);
  });
}

export async function listStudentContacts(db: Db): Promise<StudentContact[]> {
  return db.studentContacts.toArray();
}

export async function setStudentContact(db: Db, studentId: string, contactId: string, linked: boolean): Promise<void> {
  await db.transaction("rw", [db.studentContacts, db.students, db.parentContacts], async () => {
    if (!(await db.students.get(studentId)) || !(await db.parentContacts.get(contactId))) {
      throw new DomainError("Nie znaleziono ucznia lub adresu.");
    }
    const existing = await db.studentContacts.where("[studentId+contactId]").equals([studentId, contactId]).first();
    if (linked && !existing) await db.studentContacts.add({ id: newId(), studentId, contactId });
    if (!linked && existing) await db.studentContacts.delete(existing.id);
  });
}

// Addresses for the given students and the students that have none.
export async function resolveRecipients(
  db: Db,
  studentIds: string[],
): Promise<{ addresses: string[]; withoutAddress: string[] }> {
  const links = await db.studentContacts.where("studentId").anyOf(studentIds).toArray();
  const contacts = await db.parentContacts.bulkGet([...new Set(links.map((link) => link.contactId))]);
  const emailById = new Map(contacts.flatMap((contact) => (contact ? [[contact.id, contact.email] as const] : [])));
  const addresses = new Set<string>();
  const withoutAddress: string[] = [];
  for (const studentId of studentIds) {
    const own = links
      .filter((link) => link.studentId === studentId)
      .flatMap((link) => emailById.get(link.contactId) ?? []);
    if (own.length === 0) withoutAddress.push(studentId);
    own.forEach((email) => addresses.add(email));
  }
  return { addresses: [...addresses], withoutAddress };
}

// Message history

export async function recordMessagePreparation(db: Db, entry: Omit<MessagePreparation, "id">): Promise<void> {
  await db.transaction("rw", [db.classes, db.messagePreparations], async () => {
    if (!(await getClass(db, entry.classId))) throw new DomainError("Nie znaleziono klasy.");
    await db.messagePreparations.add({ id: newId(), ...entry });
  });
}

export async function listMessagePreparations(db: Db, limit = 20): Promise<MessagePreparation[]> {
  return db.messagePreparations.orderBy("preparedAt").reverse().limit(limit).toArray();
}
