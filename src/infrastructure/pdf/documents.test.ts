import { describe, expect, it } from "vitest";
import { certificateDocument, tripCardDocument } from "./documents";

const text = (value: unknown): string => JSON.stringify(value);

describe("certificate", () => {
  const document = certificateDocument({
    schoolName: "Moja szkoła",
    yearLabel: "Rok szkolny 2026/2027",
    className: "1A",
    grades: [
      { subject: "Matematyka", value: 5 },
      { subject: "Plastyka", value: null },
    ],
    conduct: "wzorowe",
    points: 7,
  });

  it("shows the agreed results and leaves the name blank for handwriting", () => {
    const json = text(document.content);
    for (const expected of ["Matematyka", "wzorowe", "Rok szkolny 2026/2027", "Klasa: 1A", "Punkty: 7"]) {
      expect(json).toContain(expected);
    }
    expect(json).toMatch(/Imię: _{20,}/);
    expect(json).toMatch(/Nazwisko: _{20,}/);
    expect(document.pageSize).toBe("A4");
  });

  it("marks a missing final grade and conduct instead of inventing one", () => {
    const empty = certificateDocument({
      schoolName: "S",
      yearLabel: "R",
      className: "1A",
      grades: [{ subject: "X", value: null }],
      conduct: null,
      points: 0,
    });
    expect(text(empty.content)).toContain("Zachowanie: —");
    expect(text(empty.content)).toContain('"—"');
  });
});

describe("trip card", () => {
  it("is a blank form with the agreed fields", () => {
    const json = text(tripCardDocument().content);
    for (const field of [
      "Data",
      "Cel wycieczki",
      "Klasa",
      "Godzina wyjazdu",
      "Godzina powrotu",
      "Opiekunowie",
      "Uczestnicy",
      "Uwagi",
      "Podpis",
    ]) {
      expect(json).toContain(field);
    }
    expect(json).not.toMatch(/Klasa: [^_"]/);
  });
});
