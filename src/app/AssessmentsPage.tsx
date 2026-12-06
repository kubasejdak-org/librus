import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton, SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { formatDatePl, toDateString } from "@/features/diary/dates";
import type { Assessment, AssessmentKind } from "@/features/organization/types";
import type { Subject } from "@/features/school/types";
import {
  addAssessment,
  deleteAssessment,
  listAssessments,
  updateAssessment,
} from "@/infrastructure/database/organizationRepository";
import { organizationStrings as t } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";

function AssessmentForm({
  classId,
  subjects,
  editing,
  onDone,
  onCancel,
}: {
  classId: string;
  subjects: Subject[];
  editing: Assessment | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const { db } = useApp();
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? "");
  const [kind, setKind] = useState<AssessmentKind>(editing?.kind ?? "test");
  const [date, setDate] = useState(editing?.date ?? toDateString(new Date()));
  const [topics, setTopics] = useState(editing?.studyTopics ?? "");
  const [notify, setNotify] = useState(editing?.notifyParents ?? false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || subjectId !== "" || topics !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!subjectId) return setError(t.chooseSubject);
    const input = { subjectId, kind, date, studyTopics: topics, notifyParents: notify };
    try {
      if (editing) await updateAssessment(db, editing.id, input);
      else await addAssessment(db, classId, input);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const suffix = editing ? `-${editing.id}` : "";
  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      <SelectField
        id={`as-kind${suffix}`}
        label={t.kind}
        value={kind}
        onChange={(value) => setKind(value as AssessmentKind)}
      >
        <option value="test">{t.test}</option>
        <option value="quiz">{t.quiz}</option>
      </SelectField>
      <SelectField id={`as-subject${suffix}`} label={t.subject} value={subjectId} onChange={setSubjectId}>
        <option value="">{t.chooseSubject}</option>
        {subjects
          .filter((subject) => !subject.archivedAt || subject.id === editing?.subjectId)
          .map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
      </SelectField>
      <TextField id={`as-date${suffix}`} label={t.dueDate} type="date" value={date} onChange={setDate} />
      <TextAreaField id={`as-topics${suffix}`} label={t.studyTopics} value={topics} onChange={setTopics} />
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
        <Button type="submit">{editing ? t.saveAssessment : t.addAssessment}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

export function AssessmentsPage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const classData = useClassData(classId);
  const assessments = useLoad(() => listAssessments(db, classId), [db, classId]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !assessments.data) return <p>{strings.loading}</p>;
  const { schoolClass, subjects, activeSubjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.assessmentsTitle} – {schoolClass.name}
      </h2>
      {assessments.data.length === 0 && <p>{t.noAssessments}</p>}
      <ul className="space-y-4" data-testid="assessment-list">
        {assessments.data.map((item) =>
          editingId === item.id ? (
            <li key={item.id}>
              <AssessmentForm
                classId={classId}
                subjects={subjects}
                editing={item}
                onDone={() => {
                  setEditingId(null);
                  assessments.reload();
                }}
                onCancel={() => setEditingId(null)}
              />
            </li>
          ) : (
            <li key={item.id} className="space-y-2 rounded-2xl border-2 border-black p-3 text-lg">
              <p className="font-bold">
                {item.kind === "test" ? t.test : t.quiz}: {subjectName(item.subjectId)}, {formatDatePl(item.date)}
              </p>
              {item.studyTopics && <p>{item.studyTopics}</p>}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  aria-label={`${t.edit}: ${subjectName(item.subjectId)} ${item.date}`}
                  onClick={() => setEditingId(item.id)}
                >
                  {t.edit}
                </Button>
                <DeleteButton
                  label={t.delete}
                  confirmLabel={t.confirmDelete}
                  cancelLabel={strings.cancel}
                  onConfirm={async () => {
                    await deleteAssessment(db, item.id);
                    assessments.reload();
                  }}
                />
                {item.notifyParents && (
                  <Button asChild variant="outline">
                    <Link to={`/klasy/${classId}/wiadomosc?typ=assessments`}>{t.notifyLink}</Link>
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
        <AssessmentForm
          key={`new-${formKey}`}
          classId={classId}
          subjects={subjects}
          editing={null}
          onDone={() => {
            setFormKey((value) => value + 1);
            assessments.reload();
          }}
        />
      )}
    </main>
  );
}
