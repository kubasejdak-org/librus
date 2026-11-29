import { describe, expect, it } from "vitest";
import type { Grade } from "@/features/diary/types";
import type { Assessment, Homework } from "@/features/organization/types";
import { composeMessage, type ComposeContext } from "./compose";

const grade: Grade = {
  id: "g",
  enrollmentId: "e",
  subjectId: "math",
  lessonId: null,
  date: "2026-11-30",
  value: 4,
  modifier: "+",
  reason: "kartkówka",
  description: "",
  notifyParents: true,
};
const homework: Homework[] = [
  { id: "h1", classId: "c", subjectId: "math", description: "Zadanie 5", dueDate: "2026-12-02", notifyParents: false },
  { id: "h2", classId: "c", subjectId: "math", description: "Stare", dueDate: "2026-11-01", notifyParents: false },
];
const assessments: Assessment[] = [
  {
    id: "a1",
    classId: "c",
    subjectId: "math",
    kind: "test",
    date: "2026-12-05",
    studyTopics: "Ułamki",
    notifyParents: false,
  },
];

const context = (overrides: Partial<ComposeContext> = {}): ComposeContext => ({
  className: "1A",
  subjectName: () => "Matematyka",
  today: "2026-11-30",
  studentName: null,
  grades: [grade],
  homework,
  assessments,
  ...overrides,
});

describe("composeMessage", () => {
  it("includes a student's grades only for a single-student message", () => {
    const single = composeMessage("grades", context({ studentName: "Anna Przykładowa" }));
    expect(single.body).toContain("Matematyka: 4+ (kartkówka)");
    const group = composeMessage("grades", context());
    expect(group.body).not.toContain("4+");
  });

  it("lists only upcoming homework and assessments", () => {
    const hw = composeMessage("homework", context());
    expect(hw.body).toContain("Zadanie 5");
    expect(hw.body).not.toContain("Stare");
    const tests = composeMessage("assessments", context());
    expect(tests.body).toContain("Sprawdzian z przedmiotu Matematyka");
    expect(tests.body).toContain("Zakres: Ułamki");
  });

  it("states when there is nothing to report", () => {
    expect(composeMessage("homework", context({ homework: [] })).body).toContain("Brak zadanych prac domowych.");
  });
});
