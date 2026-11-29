import { describe, expect, it } from "vitest";
import {
  defaultSchoolYear,
  normalizeName,
  parseRegisterNumber,
  validatePin,
  validateRequiredName,
  validateYearDates,
} from "./validation";

describe("validation", () => {
  it("normalizes whitespace and rejects empty names", () => {
    expect(normalizeName("  Jan   Maria ")).toBe("Jan Maria");
    expect(validateRequiredName("   ", "pusto")).toEqual({ ok: false, error: "pusto" });
    expect(validateRequiredName(" 1A ", "pusto")).toEqual({ ok: true, value: "1A" });
  });

  it("accepts only positive integer register numbers", () => {
    expect(parseRegisterNumber("12")).toEqual({ ok: true, value: 12 });
    for (const bad of ["", "0", "-1", "1.5", "abc", "12345"]) expect(parseRegisterNumber(bad).ok).toBe(false);
  });

  it("requires a four-digit PIN", () => {
    expect(validatePin("0123").ok).toBe(true);
    for (const bad of ["123", "12345", "12a4", ""]) expect(validatePin(bad).ok).toBe(false);
  });

  it("validates real dates in order", () => {
    expect(validateYearDates("2026-09-01", "2027-06-30").ok).toBe(true);
    expect(validateYearDates("2026-02-30", "2027-06-30").ok).toBe(false);
    expect(validateYearDates("2027-06-30", "2026-09-01").ok).toBe(false);
  });

  it("proposes the school year around the current date", () => {
    expect(defaultSchoolYear(new Date(2026, 10, 29)).label).toBe("Rok szkolny 2026/2027");
    expect(defaultSchoolYear(new Date(2027, 2, 1))).toMatchObject({ startDate: "2026-09-01", endDate: "2027-06-30" });
  });
});
