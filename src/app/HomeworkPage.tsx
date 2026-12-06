import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton, SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { addDays, formatDatePl, toDateString } from "@/features/diary/dates";
import type { RosterEntry, Subject } from "@/features/school/types";
import type { Homework } from "@/features/organization/types";
import {
  addHomework,
  deleteHomework,
  listCompletions,
  listHomework,
  setHomeworkDone,
  updateHomework,
} from "@/infrastructure/database/organizationRepository";
import { organizationStrings as t } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";

function HomeworkForm({
  classId,
  subjects,
  editing,
  onDone,
  onCancel,
}: {
  classId: string;
  subjects: Subject[];
  editing: Homework | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const { db } = useApp();
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? addDays(toDateString(new Date()), 1));
  const [notify, setNotify] = useState(editing?.notifyParents ?? false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || subjectId !== "" || description !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!subjectId) return setError(t.chooseSubject);
    const input = { subjectId, description, dueDate, notifyParents: notify };
    try {
      if (editing) await updateHomework(db, editing.id, input);
      else await addHomework(db, classId, input);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const suffix = editing ? `-${editing.id}` : "";
  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      <SelectField id={`hw-subject${suffix}`} label={t.subject} value={subjectId} onChange={setSubjectId}>
        <option value="">{t.chooseSubject}</option>
        {subjects
          .filter((subject) => !subject.archivedAt || subject.id === editing?.subjectId)
          .map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
      </SelectField>
      <TextAreaField
        id={`hw-description${suffix}`}
        label={t.homeworkDescription}
        value={description}
        onChange={setDescription}
      />
      <TextField id={`hw-due${suffix}`} label={t.dueDate} type="date" value={dueDate} onChange={setDueDate} />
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
        <Button type="submit">{editing ? t.saveHomework : t.addHomework}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

function Completion({
  homework,
  roster,
  doneIds,
  onChanged,
}: {
  homework: Homework;
  roster: RosterEntry[];
  doneIds: Set<string>;
  onChanged: () => void;
}) {
  const { db } = useApp();
  const [open, setOpen] = useState(false);
  const doneCount = roster.filter((entry) => doneIds.has(entry.enrollment.id)).length;
  return (
    <div className="space-y-2">
      <p>
        {t.doneCount}: {doneCount} {t.of} {roster.length}
      </p>
      <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t.students}
      </Button>
      {open && (
        <ul className="space-y-1">
          {roster.map((entry) => (
            <li key={entry.enrollment.id}>
              <label className="flex min-h-12 items-center gap-3 text-lg">
                <input
                  type="checkbox"
                  className="size-6"
                  checked={doneIds.has(entry.enrollment.id)}
                  onChange={async (event) => {
                    await setHomeworkDone(db, homework.id, entry.enrollment.id, event.target.checked);
                    onChanged();
                  }}
                />
                {entry.student.lastName} {entry.student.firstName} – {t.done}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function HomeworkPage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const classData = useClassData(classId);
  const homework = useLoad(async () => {
    const items = await listHomework(db, classId);
    const completions = await listCompletions(
      db,
      items.map((item) => item.id),
    );
    return { items, completions };
  }, [db, classId]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !homework.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects, activeSubjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const { items, completions } = homework.data;
  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.homeworkTitle} – {schoolClass.name}
      </h2>
      {items.length === 0 && <p>{t.noHomework}</p>}
      <ul className="space-y-4" data-testid="homework-list">
        {items.map((item) =>
          editingId === item.id ? (
            <li key={item.id}>
              <HomeworkForm
                classId={classId}
                subjects={subjects}
                editing={item}
                onDone={() => {
                  setEditingId(null);
                  homework.reload();
                }}
                onCancel={() => setEditingId(null)}
              />
            </li>
          ) : (
            <li key={item.id} className="space-y-2 rounded-2xl border-2 border-black p-3 text-lg">
              <p className="font-bold">
                {subjectName(item.subjectId)}: {item.description}
              </p>
              <p>
                {t.dueDate}: {formatDatePl(item.dueDate)}
              </p>
              <Completion
                homework={item}
                roster={roster}
                doneIds={
                  new Set(completions.filter((c) => c.homeworkId === item.id && c.done).map((c) => c.enrollmentId))
                }
                onChanged={homework.reload}
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  aria-label={`${t.edit}: ${item.description}`}
                  onClick={() => setEditingId(item.id)}
                >
                  {t.edit}
                </Button>
                <DeleteButton
                  label={t.delete}
                  confirmLabel={t.confirmDelete}
                  cancelLabel={strings.cancel}
                  onConfirm={async () => {
                    await deleteHomework(db, item.id);
                    homework.reload();
                  }}
                />
                {item.notifyParents && (
                  <Button asChild variant="outline">
                    <Link to={`/klasy/${classId}/wiadomosc?typ=homework`}>{t.notifyLink}</Link>
                  </Button>
                )}
              </div>
            </li>
          ),
        )}
      </ul>
      {activeSubjects.length === 0 ? (
        <p>{t.needSubjects}</p>
      ) : (
        <HomeworkForm
          key={`new-${formKey}`}
          classId={classId}
          subjects={subjects}
          editing={null}
          onDone={() => {
            setFormKey((value) => value + 1);
            homework.reload();
          }}
        />
      )}
    </main>
  );
}
