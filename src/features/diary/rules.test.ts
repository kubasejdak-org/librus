import { describe, expect, it } from "vitest";
import { addDays, isValidDateString, toDateString, weekdayOf } from "./dates";
import { countAttendance, formatGrade, groupBy, timesOverlap, validateGrade, validateTimes } from "./rules";

describe("grades", () => {
  it("accepts 1–6 and rejects other values", () => {
    expect(validateGrade(4, null).ok).toBe(true);
    for (const bad of [0, 7, 3.5, NaN]) expect(validateGrade(bad, null).ok).toBe(false);
  });

  it("allows + and − only where they exist", () => {
    expect(validateGrade(1, "+").ok).toBe(true);
    expect(validateGrade(1, "-").ok).toBe(false);
    expect(validateGrade(5, "-").ok).toBe(true);
    expect(validateGrade(6, "+").ok).toBe(false);
    expect(validateGrade(6, "-").ok).toBe(false);
  });

  it("formats grades with a typographic minus", () => {
    expect(formatGrade({ value: 4, modifier: "+" })).toBe("4+");
    expect(formatGrade({ value: 3, modifier: "-" })).toBe("3−");
    expect(formatGrade({ value: 5, modifier: null })).toBe("5");
  });
});

describe("times", () => {
  it("requires HH:mm and an end after the start", () => {
    expect(validateTimes("08:00", "08:45").ok).toBe(true);
    expect(validateTimes("8:00", "08:45").ok).toBe(false);
    expect(validateTimes("24:00", "24:30").ok).toBe(false);
    expect(validateTimes("09:00", "09:00").ok).toBe(false);
  });

  it("treats touching lessons as non-overlapping", () => {
    expect(timesOverlap("08:00", "08:45", "08:45", "09:30")).toBe(false);
    expect(timesOverlap("08:00", "08:45", "08:30", "09:00")).toBe(true);
  });
});

describe("helpers", () => {
  it("counts attendance statuses and groups items", () => {
    expect(countAttendance(["present", "late", "present"])).toEqual({ present: 2, absent: 0, late: 1, excused: 0 });
    expect([...groupBy([1, 2, 3, 4], (n) => (n % 2 ? "odd" : "even")).entries()]).toEqual([
      ["odd", [1, 3]],
      ["even", [2, 4]],
    ]);
  });

  it("does local calendar date arithmetic", () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(weekdayOf("2026-11-29")).toBe(7);
    expect(weekdayOf("2026-11-30")).toBe(1);
    expect(isValidDateString("2026-02-30")).toBe(false);
  });
});
