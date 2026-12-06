import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton, SelectField, TextField } from "@/components/ui/fields";
import { WEEKDAYS } from "@/features/diary/rules";
import type { TimetableSlot, Weekday } from "@/features/diary/types";
import { addSlot, deleteSlot, listSlots, updateSlot } from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";
import type { Subject } from "@/features/school/types";

function SlotForm({
  classId,
  subjects,
  editing,
  onDone,
}: {
  classId: string;
  subjects: Subject[];
  editing: TimetableSlot | null;
  onDone: () => void;
}) {
  const { db } = useApp();
  const [weekday, setWeekday] = useState(String(editing?.weekday ?? 1));
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? "");
  const [startTime, setStartTime] = useState(editing?.startTime ?? "");
  const [endTime, setEndTime] = useState(editing?.endTime ?? "");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || subjectId !== "" || startTime !== "" || endTime !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!subjectId) return setError(t.chooseSubject);
    const input = { subjectId, weekday: Number(weekday) as Weekday, startTime, endTime };
    try {
      if (editing) await updateSlot(db, editing.id, input);
      else await addSlot(db, classId, input);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      <SelectField id="slot-weekday" label={t.weekday} value={weekday} onChange={setWeekday}>
        {WEEKDAYS.map((day) => (
          <option key={day.value} value={day.value}>
            {day.label}
          </option>
        ))}
      </SelectField>
      <SelectField id="slot-subject" label={t.subject} value={subjectId} onChange={setSubjectId}>
        <option value="">{t.chooseSubject}</option>
        {subjects
          .filter((subject) => !subject.archivedAt || subject.id === editing?.subjectId)
          .map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
      </SelectField>
      <TextField id="slot-start" label={t.startTime} value={startTime} onChange={setStartTime} />
      <TextField id="slot-end" label={t.endTime} value={endTime} onChange={setEndTime} />
      {error && <p role="alert">{error}</p>}
      <Button type="submit">{editing ? t.saveSlot : t.addSlot}</Button>
    </form>
  );
}

export function TimetablePage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const classData = useClassData(classId);
  const slots = useLoad(() => listSlots(db, classId), [db, classId]);
  const [editing, setEditing] = useState<TimetableSlot | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !slots.data) return <p>{strings.loading}</p>;
  const { schoolClass, subjects, activeSubjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";

  const done = () => {
    setEditing(null);
    setFormKey((value) => value + 1);
    slots.reload();
  };

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.timetableTitle} – {schoolClass.name}
      </h2>
      {slots.data.length === 0 && <p>{t.timetableEmpty}</p>}
      {WEEKDAYS.map((day) => {
        const daySlots = slots.data!.filter((slot) => slot.weekday === day.value);
        if (daySlots.length === 0) return null;
        return (
          <section key={day.value} aria-label={day.label}>
            <h3 className="text-xl font-bold">{day.label}</h3>
            <ul className="space-y-2">
              {daySlots.map((slot) => (
                <li key={slot.id} className="flex flex-wrap items-center gap-3 text-lg">
                  <span>
                    {slot.startTime}–{slot.endTime} {subjectName(slot.subjectId)}
                  </span>
                  <Button variant="outline" onClick={() => setEditing(slot)}>
                    {t.edit}
                  </Button>
                  <DeleteButton
                    label={t.delete}
                    confirmLabel={t.confirmDelete}
                    cancelLabel={strings.cancel}
                    onConfirm={async () => {
                      await deleteSlot(db, slot.id);
                      slots.reload();
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!editing && activeSubjects.length === 0 ? (
        <p>{t.needSubjects}</p>
      ) : (
        <SlotForm
          key={editing ? editing.id : `new-${formKey}`}
          classId={classId}
          subjects={subjects}
          editing={editing}
          onDone={done}
        />
      )}
    </main>
  );
}
