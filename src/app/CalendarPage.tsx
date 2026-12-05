import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { DeleteButton, SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { formatDatePl, toDateString } from "@/features/diary/dates";
import type { CalendarEvent } from "@/features/organization/types";
import { listSubjects, listClasses } from "@/infrastructure/database/schoolRepository";
import {
  addEvent,
  deleteEvent,
  listAssessmentsForClasses,
  listEventsInRange,
  updateEvent,
} from "@/infrastructure/database/organizationRepository";
import { organizationStrings as t } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

// The calendar uses the pink accent from the UI design; selection colour is proposed there.
const PINK = "text-[#C04485]";

const pad = (value: number) => String(value).padStart(2, "0");

function EventForm({
  date,
  editing,
  onDone,
  onCancel,
}: {
  date: string;
  editing: CalendarEvent | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const { db, settings } = useApp();
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [day, setDay] = useState(editing?.date ?? date);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || name !== "" || description !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      if (editing) await updateEvent(db, editing.id, { date: day, name, description });
      else await addEvent(db, settings.activeSessionId, { date: day, name, description });
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const suffix = editing ? `-${editing.id}` : "";
  return (
    <form className="space-y-3 rounded-md border-2 border-[#C04485] p-4" onSubmit={onSubmit}>
      <TextField id={`event-name${suffix}`} label={t.eventName} value={name} onChange={setName} />
      <TextField id={`event-date${suffix}`} label={t.eventDate} type="date" value={day} onChange={setDay} />
      <TextAreaField
        id={`event-description${suffix}`}
        label={t.eventDescription}
        value={description}
        onChange={setDescription}
      />
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="bg-[#C04485] text-white">
          {editing ? t.saveEvent : t.addEvent}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

export function CalendarPage() {
  const { db, settings } = useApp();
  const today = toDateString(new Date());
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [selected, setSelected] = useState(today);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const from = `${year}-${pad(month + 1)}-01`;
  const to = `${year}-${pad(month + 1)}-31`;
  const data = useLoad(async () => {
    const classes = await listClasses(db, settings.activeYearId);
    const [events, assessments, subjectLists] = await Promise.all([
      listEventsInRange(db, settings.activeSessionId, from, to),
      listAssessmentsForClasses(
        db,
        classes.map((item) => item.id),
      ),
      Promise.all(classes.map((item) => listSubjects(db, item.id))),
    ]);
    return {
      classes,
      events,
      assessments: assessments.filter((a) => a.date >= from && a.date <= to),
      subjects: subjectLists.flat(),
    };
  }, [db, settings.activeSessionId, settings.activeYearId, from, to]);

  const move = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  if (!data.data) return <p>{strings.loading}</p>;
  const { classes, events, assessments, subjects } = data.data;

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const dateOf = (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
  const countOn = (date: string) =>
    events.filter((event) => event.date === date).length + assessments.filter((item) => item.date === date).length;

  const dayEvents = events.filter((event) => event.date === selected);
  const dayAssessments = assessments.filter((item) => item.date === selected);
  const className = (id: string) => classes.find((item) => item.id === id)?.name ?? "?";
  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";

  return (
    <main className="space-y-6">
      <h2 className={`text-2xl font-bold ${PINK}`}>{t.calendarTitle}</h2>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="min-h-16 flex-col gap-0 border-[#C04485] px-1 py-1 text-base text-[#C04485]"
          aria-label={t.previousMonth}
          onClick={() => move(-1)}
        >
          <Icon name="prev" className="size-6" />
          Poprzedni
        </Button>
        <Button
          variant="outline"
          className="min-h-16 flex-col gap-0 border-[#C04485] px-1 py-1 text-base text-[#C04485]"
          aria-label={t.nextMonth}
          onClick={() => move(1)}
        >
          <Icon name="next" className="size-6" />
          Następny
        </Button>
      </div>
      <div className="grid grid-cols-2 items-end gap-2">
        <SelectField
          id="calendar-month"
          label={t.month}
          value={String(month)}
          onChange={(value) => setMonth(Number(value))}
        >
          {t.months.map((name, index) => (
            <option key={name} value={index}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField
          id="calendar-year"
          label={t.year}
          type="number"
          value={String(year)}
          onChange={(value) => Number(value) >= 1900 && Number(value) <= 2200 && setYear(Number(value))}
        />
      </div>

      <table
        className="w-full table-fixed text-center"
        aria-label={`${t.months[month]} ${year}`}
        data-testid="calendar"
      >
        <thead>
          <tr>
            {t.weekdaysShort.map((name) => (
              <th key={name} scope="col" className={PINK}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => (
            <tr key={week}>
              {Array.from({ length: 7 }, (_, index) => {
                const day = cells[week * 7 + index];
                if (!day) return <td key={index} />;
                const date = dateOf(day);
                const count = countOn(date);
                const isSelected = date === selected;
                return (
                  <td key={index}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${formatDatePl(date)}${count ? `, ${t.entries}: ${count}` : ""}`}
                      className={`min-h-12 w-full rounded-md text-xl ${PINK} ${isSelected ? "bg-[#FCE0EF] font-bold" : ""} ${date === today ? "underline" : ""}`}
                      onClick={() => setSelected(date)}
                    >
                      {day}
                      {count > 0 && <span aria-hidden> •</span>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <section className="space-y-3" aria-labelledby="day-entries">
        <h3 id="day-entries" className={`text-xl font-bold ${PINK}`}>
          {formatDatePl(selected)}
        </h3>
        {dayEvents.length === 0 && dayAssessments.length === 0 && <p>{t.noEntries}</p>}
        <ul className="space-y-2 text-lg" data-testid="day-entries">
          {dayAssessments.map((item) => (
            <li key={item.id} className={PINK}>
              {item.kind === "test" ? t.test : t.quiz}: {className(item.classId)}, {subjectName(item.subjectId)}
              {item.studyTopics && ` – ${item.studyTopics}`}
            </li>
          ))}
          {dayEvents.map((event) =>
            editingId === event.id ? (
              <li key={event.id}>
                <EventForm
                  date={selected}
                  editing={event}
                  onDone={() => {
                    setEditingId(null);
                    data.reload();
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <li key={event.id} className="flex flex-wrap items-center gap-3">
                <span className={PINK}>
                  <strong>{event.name}</strong>
                  {event.description && ` – ${event.description}`}
                </span>
                <Button
                  variant="outline"
                  aria-label={`${t.edit}: ${event.name}`}
                  onClick={() => setEditingId(event.id)}
                >
                  {t.edit}
                </Button>
                <DeleteButton
                  label={t.delete}
                  confirmLabel={t.confirmDelete}
                  cancelLabel={strings.cancel}
                  onConfirm={async () => {
                    await deleteEvent(db, event.id);
                    data.reload();
                  }}
                />
              </li>
            ),
          )}
        </ul>
        <EventForm
          key={`${selected}-${formKey}`}
          date={selected}
          editing={null}
          onDone={() => {
            setFormKey((value) => value + 1);
            data.reload();
          }}
        />
      </section>
    </main>
  );
}
