import { addSubject } from "./subjectFixtures";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "./db";
import {
  addAssessment,
  addContact,
  addEvent,
  addHomework,
  deleteContact,
  deleteHomework,
  listCompletions,
  listContacts,
  listEventsInRange,
  listMessagePreparations,
  recordMessagePreparation,
  resolveRecipients,
  setHomeworkDone,
  setStudentContact,
} from "./organizationRepository";
import { addStudent, createClass, DomainError, ensureInitialData } from "./schoolRepository";

let db: Db;

beforeEach(() => {
  db = createDb(`librus-${Math.random()}`);
});

afterEach(async () => {
  await db.delete();
});

async function setup() {
  const settings = await ensureInitialData(db);
  const schoolClass = await createClass(db, settings.activeYearId, "1A");
  const other = await createClass(db, settings.activeYearId, "1B");
  const math = await addSubject(db, schoolClass.id, "Matematyka");
  const foreign = await addSubject(db, other.id, "Muzyka");
  const ann = await addStudent(db, schoolClass.id, { registerNumber: 1, lastName: "A", firstName: "Anna" });
  const jan = await addStudent(db, schoolClass.id, { registerNumber: 2, lastName: "B", firstName: "Jan" });
  const outsider = await addStudent(db, other.id, { registerNumber: 1, lastName: "C", firstName: "Ola" });
  return { settings, schoolClass, math, foreign, ann, jan, outsider };
}

const homeworkInput = (subjectId: string) => ({
  subjectId,
  description: " Zadanie 1 ",
  dueDate: "2026-12-01",
  notifyParents: true,
});

describe("homework", () => {
  it("validates input and tracks done per student, defaulting to not done", async () => {
    const { schoolClass, math, foreign, ann, jan, outsider } = await setup();
    await expect(
      addHomework(db, schoolClass.id, { ...homeworkInput(math.id), description: " " }),
    ).rejects.toBeInstanceOf(DomainError);
    await expect(
      addHomework(db, schoolClass.id, { ...homeworkInput(math.id), dueDate: "2026-02-30" }),
    ).rejects.toBeInstanceOf(DomainError);
    await expect(addHomework(db, schoolClass.id, homeworkInput(foreign.id))).rejects.toBeInstanceOf(DomainError);

    const homework = await addHomework(db, schoolClass.id, homeworkInput(math.id));
    expect(homework.description).toBe("Zadanie 1");

    await setHomeworkDone(db, homework.id, ann.enrollment.id, true);
    await setHomeworkDone(db, homework.id, ann.enrollment.id, false);
    await setHomeworkDone(db, homework.id, ann.enrollment.id, true);
    await expect(setHomeworkDone(db, homework.id, outsider.enrollment.id, true)).rejects.toBeInstanceOf(DomainError);

    const completions = await listCompletions(db, [homework.id]);
    expect(completions.map((item) => [item.enrollmentId, item.done])).toEqual([[ann.enrollment.id, true]]);
    expect(completions.some((item) => item.enrollmentId === jan.enrollment.id)).toBe(false);

    await deleteHomework(db, homework.id);
    expect(await db.homeworkCompletions.count()).toBe(0);
  });
});

describe("assessments and events", () => {
  it("requires a valid date and a subject of the class", async () => {
    const { schoolClass, math, foreign } = await setup();
    const input = {
      subjectId: math.id,
      kind: "test" as const,
      date: "2026-12-05",
      studyTopics: " Ułamki ",
      notifyParents: false,
    };
    expect((await addAssessment(db, schoolClass.id, input)).studyTopics).toBe("Ułamki");
    await expect(addAssessment(db, schoolClass.id, { ...input, date: "jutro" })).rejects.toBeInstanceOf(DomainError);
    await expect(addAssessment(db, schoolClass.id, { ...input, subjectId: foreign.id })).rejects.toBeInstanceOf(
      DomainError,
    );
  });

  it("lists session events within a month range only", async () => {
    const { settings } = await setup();
    await addEvent(db, settings.activeSessionId, { date: "2026-12-06", name: "Mikołajki", description: "" });
    await addEvent(db, settings.activeSessionId, { date: "2027-01-10", name: "Wycieczka", description: "" });
    await expect(
      addEvent(db, settings.activeSessionId, { date: "2026-12-06", name: " ", description: "" }),
    ).rejects.toBeInstanceOf(DomainError);

    const december = await listEventsInRange(db, settings.activeSessionId, "2026-12-01", "2026-12-31");
    expect(december.map((event) => event.name)).toEqual(["Mikołajki"]);
  });
});

describe("contacts and recipients", () => {
  it("normalizes and de-duplicates addresses and rejects invalid ones", async () => {
    await setup();
    await addContact(db, "  Rodzic@Przyklad.PL ");
    await expect(addContact(db, "rodzic@przyklad.pl")).rejects.toBeInstanceOf(DomainError);
    await expect(addContact(db, "to-nie-adres")).rejects.toBeInstanceOf(DomainError);
    expect((await listContacts(db)).map((contact) => contact.email)).toEqual(["rodzic@przyklad.pl"]);
  });

  it("resolves recipients, shares addresses between siblings and reports students without an address", async () => {
    const { ann, jan, outsider } = await setup();
    const parent = await addContact(db, "rodzic@przyklad.pl");
    const other = await addContact(db, "inny@przyklad.pl");
    await setStudentContact(db, ann.student.id, parent.id, true);
    await setStudentContact(db, ann.student.id, parent.id, true);
    await setStudentContact(db, outsider.student.id, parent.id, true);
    await setStudentContact(db, outsider.student.id, other.id, true);

    const result = await resolveRecipients(db, [ann.student.id, jan.student.id, outsider.student.id]);

    expect([...result.addresses].sort()).toEqual(["inny@przyklad.pl", "rodzic@przyklad.pl"]);
    expect(result.withoutAddress).toEqual([jan.student.id]);
    expect(await db.studentContacts.count()).toBe(3);

    await deleteContact(db, parent.id);
    expect(await db.studentContacts.count()).toBe(1);
  });
});

describe("message history", () => {
  it("lists the newest preparations first", async () => {
    const { schoolClass } = await setup();
    const base = { kind: "general" as const, classId: schoolClass.id, studentIds: [], to: [], bcc: [], body: "" };
    await recordMessagePreparation(db, { ...base, preparedAt: "2026-11-30T10:00:00.000Z", subject: "Starsza" });
    await recordMessagePreparation(db, { ...base, preparedAt: "2026-12-01T10:00:00.000Z", subject: "Nowsza" });
    expect((await listMessagePreparations(db)).map((entry) => entry.subject)).toEqual(["Nowsza", "Starsza"]);
  });
});
