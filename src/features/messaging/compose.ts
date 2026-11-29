import { formatDatePl } from "@/features/diary/dates";
import { formatGrade } from "@/features/diary/rules";
import type { Grade } from "@/features/diary/types";
import type { Assessment, Homework, MessageKind } from "@/features/organization/types";

export const MESSAGE_KIND_LABELS: Record<MessageKind, string> = {
  grades: "Oceny",
  homework: "Praca domowa",
  assessments: "Sprawdziany i kartkówki",
  supplies: "Przybory na zajęcia",
  trip: "Wycieczka",
  general: "Informacja ogólna",
};

export interface ComposeContext {
  className: string;
  subjectName: (subjectId: string) => string;
  today: string;
  // Present only when the message is for exactly one student, so group messages never expose individual data.
  studentName: string | null;
  grades: Grade[];
  homework: Homework[];
  assessments: Assessment[];
  supplySubjectName?: string | null;
}

export interface ComposedMessage {
  subject: string;
  body: string;
}

const GREETING = "Szanowni Państwo,";

function lines(items: string[], empty: string): string {
  return items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : empty;
}

export function composeMessage(kind: MessageKind, context: ComposeContext): ComposedMessage {
  const subjectName = context.subjectName;
  switch (kind) {
    case "grades": {
      if (!context.studentName) {
        return { subject: `Oceny – klasa ${context.className}`, body: `${GREETING}\n\n` };
      }
      const grades = context.grades.map(
        (grade) =>
          `${subjectName(grade.subjectId)}: ${formatGrade(grade)}${grade.reason ? ` (${grade.reason})` : ""}, ${formatDatePl(grade.date)}`,
      );
      return {
        subject: `Oceny – ${context.studentName}`,
        body: `${GREETING}\n\nOceny ucznia ${context.studentName}:\n${lines(grades, "Brak ocen.")}\n`,
      };
    }
    case "homework": {
      const items = context.homework
        .filter((item) => item.dueDate >= context.today)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map((item) => `${subjectName(item.subjectId)}: ${item.description} (termin: ${formatDatePl(item.dueDate)})`);
      return {
        subject: `Praca domowa – klasa ${context.className}`,
        body: `${GREETING}\n\nPrace domowe do wykonania:\n${lines(items, "Brak zadanych prac domowych.")}\n`,
      };
    }
    case "assessments": {
      const items = context.assessments
        .filter((item) => item.date >= context.today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(
          (item) =>
            `${item.kind === "test" ? "Sprawdzian" : "Kartkówka"} z przedmiotu ${subjectName(item.subjectId)}, ${formatDatePl(item.date)}${item.studyTopics ? `. Zakres: ${item.studyTopics}` : ""}`,
        );
      return {
        subject: `Sprawdziany i kartkówki – klasa ${context.className}`,
        body: `${GREETING}\n\nNadchodzące sprawdziany i kartkówki:\n${lines(items, "Brak zapowiedzianych sprawdzianów.")}\n`,
      };
    }
    case "supplies": {
      const forSubject = context.supplySubjectName ? ` z przedmiotu ${context.supplySubjectName}` : "";
      return {
        subject: `Przybory na zajęcia${forSubject} – klasa ${context.className}`,
        body: `${GREETING}\n\nNa zajęcia${forSubject} potrzebne będą:\n- \n`,
      };
    }
    case "trip":
      return {
        subject: `Wycieczka – klasa ${context.className}`,
        body: `${GREETING}\n\nInformacje o wycieczce:\nMiejsce: \nTermin: \nGodzina wyjazdu i powrotu: \n`,
      };
    case "general":
      return { subject: `Informacja – klasa ${context.className}`, body: `${GREETING}\n\n` };
  }
}
