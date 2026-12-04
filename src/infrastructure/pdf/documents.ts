// Pure document definitions (pdfmake format). Keeping them free of the pdfmake runtime makes them cheap to test.
import type { Content, TableCell } from "pdfmake/interfaces";

const BLANK = "_".repeat(34);

export interface CertificateData {
  schoolName: string;
  yearLabel: string;
  className: string;
  grades: { subject: string; value: number | null }[];
  conduct: string | null;
  points: number;
}

export interface PdfDocument {
  pageSize: "A4";
  pageMargins: [number, number, number, number];
  defaultStyle: { font: string; fontSize: number };
  content: Content[];
  info: { title: string };
}

const base = (title: string, content: Content[]): PdfDocument => ({
  pageSize: "A4",
  pageMargins: [56, 56, 56, 56],
  defaultStyle: { font: "Roboto", fontSize: 12 },
  content,
  info: { title },
});

const signatureLines: Content = {
  columns: [
    { text: "…………………………………\nData", alignment: "center" },
    { text: "…………………………………\nPodpis", alignment: "center" },
  ],
  margin: [0, 48, 0, 0],
};

// First and last name are deliberately left blank for handwriting.
export function certificateDocument(data: CertificateData): PdfDocument {
  const rows: TableCell[][] = [
    [
      { text: "Przedmiot", bold: true },
      { text: "Ocena końcowa", bold: true },
    ],
    ...data.grades.map((grade): TableCell[] => [
      grade.subject,
      { text: grade.value === null ? "—" : String(grade.value), alignment: "center" },
    ]),
  ];
  return base("Świadectwo szkolne", [
    { text: data.schoolName, alignment: "center", fontSize: 14 },
    { text: "Świadectwo szkolne", alignment: "center", fontSize: 24, bold: true, margin: [0, 12, 0, 24] },
    { text: `Imię: ${BLANK}`, margin: [0, 0, 0, 14] },
    { text: `Nazwisko: ${BLANK}`, margin: [0, 0, 0, 20] },
    { text: data.yearLabel },
    { text: `Klasa: ${data.className}`, margin: [0, 0, 0, 16] },
    { table: { headerRows: 1, widths: ["*", 110], body: rows }, margin: [0, 0, 0, 16] },
    { text: `Zachowanie: ${data.conduct ?? "—"}`, margin: [0, 0, 0, 6] },
    { text: `Punkty: ${data.points}` },
    signatureLines,
  ]);
}

// A blank form to be filled in by hand.
export function tripCardDocument(): PdfDocument {
  const line = (label: string): Content => ({ text: `${label}: ${"_".repeat(40)}`, margin: [0, 0, 0, 16] });
  return base("Karta wycieczki", [
    { text: "Karta wycieczki", alignment: "center", fontSize: 24, bold: true, margin: [0, 0, 0, 24] },
    line("Data"),
    line("Cel wycieczki"),
    line("Klasa"),
    line("Godzina wyjazdu"),
    line("Godzina powrotu"),
    line("Opiekunowie"),
    { text: "Uczestnicy:", margin: [0, 0, 0, 8] },
    ...Array.from({ length: 6 }, (): Content => ({ text: "_".repeat(70), margin: [0, 0, 0, 12] })),
    { text: "Uwagi:", margin: [0, 8, 0, 8] },
    ...Array.from({ length: 3 }, (): Content => ({ text: "_".repeat(70), margin: [0, 0, 0, 12] })),
    signatureLines,
  ]);
}
