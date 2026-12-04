export const CONDUCT_GRADES = ["wzorowe", "bardzo dobre", "dobre", "poprawne", "nieodpowiednie", "naganne"] as const;
export type ConductGrade = (typeof CONDUCT_GRADES)[number];

// One final grade per student and subject, 1–6 without +/−.
export interface FinalSubjectGrade {
  id: string;
  enrollmentId: string;
  subjectId: string;
  value: number;
}

export interface FinalConduct {
  id: string;
  enrollmentId: string;
  conduct: ConductGrade;
}

// A signed whole number of points; the total is the plain sum and has no automatic effect on grades.
export interface PointEntry {
  id: string;
  enrollmentId: string;
  date: string;
  amount: number;
  reason: string;
}

// Only a recorded decision; it moves nobody until the next school year is started.
export type PromotionChoice = "promote" | "repeat";

export interface PromotionDecision {
  id: string;
  enrollmentId: string;
  decision: PromotionChoice;
}
