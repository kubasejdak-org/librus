import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/fields";
import { formatDatePl } from "@/features/diary/dates";
import { formatGrade } from "@/features/diary/rules";
import type { Grade } from "@/features/diary/types";
import type { Subject } from "@/features/school/types";
import { deleteGrade } from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { GradeForm } from "./GradeForm";
import { useApp } from "./context";

// Grades with edit and delete actions.
export function GradeList({
  grades,
  subjects,
  onChanged,
  studentName,
}: {
  grades: Grade[];
  subjects: Subject[];
  onChanged: () => void;
  studentName?: (enrollmentId: string) => string;
}) {
  const { db } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <ul className="space-y-2">
      {grades.map((grade) =>
        editingId === grade.id ? (
          <li key={grade.id}>
            <GradeForm
              subjects={subjects}
              editing={grade}
              onDone={() => {
                setEditingId(null);
                onChanged();
              }}
              onCancel={() => setEditingId(null)}
            />
          </li>
        ) : (
          <li key={grade.id} className="flex flex-wrap items-center gap-3 text-lg">
            <span>
              {studentName && `${studentName(grade.enrollmentId)}: `}
              <strong>{formatGrade(grade)}</strong> {grade.reason} ({formatDatePl(grade.date)}) {grade.description}
            </span>
            <Button
              variant="outline"
              aria-label={`${t.edit}: ${studentName?.(grade.enrollmentId) ?? ""} ${formatGrade(grade)} ${grade.reason}`}
              onClick={() => setEditingId(grade.id)}
            >
              {t.edit}
            </Button>
            <DeleteButton
              label={t.delete}
              confirmLabel={t.confirmDelete}
              cancelLabel={strings.cancel}
              onConfirm={async () => {
                await deleteGrade(db, grade.id);
                onChanged();
              }}
            />
          </li>
        ),
      )}
    </ul>
  );
}
