import { describe, expect, it } from "vitest";
import { formatSigned, parsePointAmount, planTransition, totalPoints, validateFinalGrade } from "./rules";

describe("final grades and points", () => {
  it("accepts only whole grades 1–6", () => {
    expect(validateFinalGrade(4).ok).toBe(true);
    for (const bad of [0, 7, 4.5]) expect(validateFinalGrade(bad).ok).toBe(false);
  });

  it("parses signed whole points and rejects zero and text", () => {
    expect(parsePointAmount("3")).toEqual({ ok: true, value: 3 });
    expect(parsePointAmount("-2")).toEqual({ ok: true, value: -2 });
    expect(parsePointAmount("−5")).toEqual({ ok: true, value: -5 });
    expect(parsePointAmount("+4")).toEqual({ ok: true, value: 4 });
    for (const bad of ["", "0", "1.5", "abc", "12345"]) expect(parsePointAmount(bad).ok).toBe(false);
  });

  it("sums points and formats the sign", () => {
    expect(totalPoints([{ amount: 5 }, { amount: -2 }, { amount: 1 }])).toBe(4);
    expect(totalPoints([])).toBe(0);
    expect([formatSigned(3), formatSigned(-2), formatSigned(0)]).toEqual(["+3", "−2", "0"]);
  });
});

describe("planTransition", () => {
  const classes = [
    { id: "a", name: "1A" },
    { id: "b", name: "1B" },
  ];
  const student = (id: string, classId: string, registerNumber: number, choice: "promote" | "repeat" | "leave") => ({
    enrollmentId: `e-${id}`,
    studentId: id,
    classId,
    registerNumber,
    choice,
  });

  it("promotes, repeats and leaves out students", () => {
    const result = planTransition(classes, { a: "2A" }, [
      student("s1", "a", 1, "promote"),
      student("s2", "a", 2, "repeat"),
      student("s3", "a", 3, "leave"),
    ]);
    expect(result).toEqual({
      ok: true,
      value: [
        { studentId: "s1", className: "2A", registerNumber: 1, fromClassId: "a" },
        { studentId: "s2", className: "1A", registerNumber: 2, fromClassId: "a" },
      ],
    });
  });

  it("keeps register numbers unless two source classes merge into one", () => {
    const result = planTransition(classes, { a: "2A", b: "2A" }, [
      student("s1", "a", 1, "promote"),
      student("s2", "a", 2, "promote"),
      student("s3", "b", 1, "promote"),
      student("s4", "b", 2, "promote"),
    ]);
    if (!result.ok) throw new Error(result.error);
    expect(result.value.map((item) => [item.studentId, item.registerNumber])).toEqual([
      ["s1", 1],
      ["s3", 2],
      ["s2", 3],
      ["s4", 4],
    ]);
  });

  it("requires a name for the new class of promoted students only", () => {
    expect(planTransition(classes, {}, [student("s1", "a", 1, "promote")]).ok).toBe(false);
    expect(planTransition(classes, {}, [student("s1", "a", 1, "repeat")]).ok).toBe(true);
  });
});
