import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { toDateString } from "@/features/diary/dates";
import { validateGrade } from "@/features/diary/rules";
import type { Grade, GradeModifier } from "@/features/diary/types";
import type { RosterEntry, Subject } from "@/features/school/types";
import { addGrade, updateGrade } from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { describeError } from "./useLoad";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

interface GradeFormProps {
  subjects: Subject[];
  roster?: RosterEntry[]; // when given, the student can be chosen
  enrollmentId?: string; // fixed student
  subjectId?: string;
  lessonId?: string | null;
  date?: string;
  editing?: Grade | null;
  onDone: () => void;
  onCancel?: () => void;
}

export function GradeForm({
  subjects,
  roster,
  enrollmentId,
  subjectId,
  lessonId = null,
  date,
  editing = null,
  onDone,
  onCancel,
}: GradeFormProps) {
  const { db } = useApp();
  const [student, setStudent] = useState(editing?.enrollmentId ?? enrollmentId ?? "");
  const [subject, setSubject] = useState(editing?.subjectId ?? subjectId ?? "");
  const [day, setDay] = useState(editing?.date ?? date ?? toDateString(new Date()));
  const [value, setValue] = useState(editing ? String(editing.value) : "");
  const [modifier, setModifier] = useState<string>(editing?.modifier ?? "");
  const [reason, setReason] = useState(editing?.reason ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [notify, setNotify] = useState(editing?.notifyParents ?? false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || value !== "" || reason !== "" || description !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const gradeModifier = (modifier || null) as GradeModifier | null;
    const numeric = Number(value);
    const valid = validateGrade(numeric, gradeModifier);
    if (!student) return setError(t.chooseStudent);
    if (!subject) return setError(t.chooseSubject);
    if (!valid.ok) return setError(valid.error);
    const input = {
      subjectId: subject,
      lessonId: editing ? editing.lessonId : lessonId,
      date: day,
      value: numeric,
      modifier: gradeModifier,
      reason,
      description,
      notifyParents: notify,
    };
    try {
      if (editing) await updateGrade(db, editing.id, input);
      else await addGrade(db, student, input);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const suffix = editing ? `-${editing.id}` : "";
  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      {roster && !editing && (
        <SelectField id={`grade-student${suffix}`} label={t.student} value={student} onChange={setStudent}>
          <option value="">{t.chooseStudent}</option>
          {roster.map((entry) => (
            <option key={entry.enrollment.id} value={entry.enrollment.id}>
              {entry.enrollment.registerNumber}. {entry.student.lastName} {entry.student.firstName}
            </option>
          ))}
        </SelectField>
      )}
      {!subjectId && (
        <SelectField id={`grade-subject${suffix}`} label={t.subject} value={subject} onChange={setSubject}>
          <option value="">{t.chooseSubject}</option>
          {subjects
            .filter((item) => !item.archivedAt || item.id === editing?.subjectId)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </SelectField>
      )}
      <TextField id={`grade-date${suffix}`} label={t.date} type="date" value={day} onChange={setDay} />
      <SelectField id={`grade-value${suffix}`} label={t.grade} value={value} onChange={setValue}>
        <option value="">—</option>
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </SelectField>
      <SelectField id={`grade-modifier${suffix}`} label={t.modifier} value={modifier} onChange={setModifier}>
        <option value="">{t.noModifier}</option>
        <option value="+">+</option>
        <option value="-">−</option>
      </SelectField>
      <TextField
        id={`grade-reason${suffix}`}
        label={t.reason}
        list="grade-reasons"
        value={reason}
        onChange={setReason}
      />
      <datalist id="grade-reasons">
        {t.reasonSuggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>
      <TextAreaField
        id={`grade-description${suffix}`}
        label={t.description}
        value={description}
        onChange={setDescription}
      />
      <label className="flex min-h-12 items-center gap-3 text-lg">
        <input
          type="checkbox"
          className="size-6"
          checked={notify}
          onChange={(event) => setNotify(event.target.checked)}
        />
        {t.notifyParents}
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{editing ? t.saveGrade : t.addGrade}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
