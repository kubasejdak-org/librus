import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { AddToggle, BackLink, PageTitle, Tile, TileGrid } from "@/components/ui/nav";
import type { RosterEntry, SchoolClass, Subject } from "@/features/school/types";
import { parseRegisterNumber, validateRequiredName } from "@/features/school/validation";
import {
  addStudent,
  addSubject,
  DomainError,
  getClass,
  listRoster,
  listSubjects,
  renameSubject,
  updateStudent,
} from "@/infrastructure/database/schoolRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { organizationStrings as o } from "@/shared/organizationStrings";
import { yearStrings as y } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

const inputClass = "min-h-14 w-full rounded-xl border-2 border-black px-3 text-lg";

function errorMessage(error: unknown) {
  return error instanceof DomainError ? error.message : strings.genericError;
}

function StudentForm({
  classId,
  editing,
  onDone,
  onCancel,
}: {
  classId: string;
  editing: RosterEntry | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { db } = useApp();
  const [registerNumber, setRegisterNumber] = useState(editing ? String(editing.enrollment.registerNumber) : "");
  const [lastName, setLastName] = useState(editing?.student.lastName ?? "");
  const [firstName, setFirstName] = useState(editing?.student.firstName ?? "");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || registerNumber !== "" || lastName !== "" || firstName !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const number = parseRegisterNumber(registerNumber);
    const last = validateRequiredName(lastName, strings.lastNameRequired);
    const first = validateRequiredName(firstName, strings.firstNameRequired);
    if (!number.ok) return setError(number.error);
    if (!last.ok) return setError(last.error);
    if (!first.ok) return setError(first.error);
    const input = { registerNumber: number.value, lastName: last.value, firstName: first.value };
    try {
      if (editing) await updateStudent(db, editing.enrollment.id, input);
      else await addStudent(db, classId, input);
      onDone();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      <label className="block text-lg font-semibold" htmlFor="student-number">
        {strings.registerNumber}
      </label>
      <input
        id="student-number"
        className={inputClass}
        inputMode="numeric"
        value={registerNumber}
        onChange={(event) => setRegisterNumber(event.target.value)}
      />
      <label className="block text-lg font-semibold" htmlFor="student-last-name">
        {strings.lastName}
      </label>
      <input
        id="student-last-name"
        className={inputClass}
        value={lastName}
        onChange={(event) => setLastName(event.target.value)}
      />
      <label className="block text-lg font-semibold" htmlFor="student-first-name">
        {strings.firstName}
      </label>
      <input
        id="student-first-name"
        className={inputClass}
        value={firstName}
        onChange={(event) => setFirstName(event.target.value)}
      />
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{editing ? strings.saveStudent : strings.addStudent}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {strings.cancel}
        </Button>
      </div>
    </form>
  );
}

function SubjectRow({ subject, onChanged }: { subject: Subject; onChanged: () => void }) {
  const { db } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(subject.name);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing && name !== subject.name);

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-3 text-lg">
        <span>{subject.name}</span>
        <Button
          variant="outline"
          onClick={() => setEditing(true)}
          aria-label={`${strings.renameSubject}: ${subject.name}`}
        >
          {strings.renameSubject}
        </Button>
      </li>
    );
  }

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const valid = validateRequiredName(name, strings.subjectNameRequired);
    if (!valid.ok) return setError(valid.error);
    try {
      await renameSubject(db, subject.id, valid.value);
      setEditing(false);
      onChanged();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <li>
      <form className="flex flex-wrap items-center gap-3" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor={`subject-${subject.id}`}>
          {strings.subjectName}
        </label>
        <input
          id={`subject-${subject.id}`}
          className={`${inputClass} flex-1`}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit">{strings.saveSubject}</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => (setName(subject.name), setEditing(false), setError(null))}
        >
          {strings.cancel}
        </Button>
        {error && <p role="alert">{error}</p>}
      </form>
    </li>
  );
}

function SubjectsSection({ classId }: { classId: string }) {
  const { db } = useApp();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(name.length > 0);

  const refresh = useCallback(() => {
    listSubjects(db, classId).then(setSubjects, () => setError(strings.genericError));
  }, [db, classId]);

  useEffect(refresh, [refresh]);

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const valid = validateRequiredName(name, strings.subjectNameRequired);
    if (!valid.ok) return setError(valid.error);
    try {
      await addSubject(db, classId, valid.value);
      setName("");
      setError(null);
      setOpen(false);
      refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="subjects-title">
      <h3 id="subjects-title" className="text-2xl font-bold">
        {strings.subjectsTitle}
      </h3>
      {subjects.length === 0 ? (
        <p>{strings.subjectsEmpty}</p>
      ) : (
        <ul className="space-y-2" data-testid="subject-list">
          {subjects.map((subject) => (
            <SubjectRow key={`${subject.id}-${subject.name}`} subject={subject} onChanged={refresh} />
          ))}
        </ul>
      )}
      <AddToggle label={strings.newSubject} open={open} onOpenChange={setOpen}>
        <form className="space-y-3" onSubmit={onSubmit}>
          <label className="block text-lg font-semibold" htmlFor="subject-name">
            {strings.subjectName}
          </label>
          <input
            id="subject-name"
            className={inputClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="submit">{strings.addSubject}</Button>
            <Button type="button" variant="outline" onClick={() => (setName(""), setError(null), setOpen(false))}>
              {strings.cancel}
            </Button>
          </div>
        </form>
      </AddToggle>
    </section>
  );
}

export function ClassPage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const [schoolClass, setSchoolClass] = useState<SchoolClass | null | undefined>(undefined);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [editing, setEditing] = useState<RosterEntry | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [showForm, setShowForm] = useState(false);

  const refreshRoster = useCallback(() => {
    listRoster(db, classId).then(setRoster);
  }, [db, classId]);

  useEffect(() => {
    getClass(db, classId).then((found) => setSchoolClass(found ?? null));
    refreshRoster();
  }, [db, classId, refreshRoster]);

  if (schoolClass === undefined) return <p>{strings.loading}</p>;
  if (schoolClass === null) return <p>{strings.classNotFound}</p>;

  const done = () => {
    setEditing(null);
    setShowForm(false);
    setFormKey((value) => value + 1);
    refreshRoster();
  };

  return (
    <main className="space-y-8">
      <BackLink to="/">{strings.back}</BackLink>
      <PageTitle icon="classes">
        {strings.className_} {schoolClass.name}
      </PageTitle>
      <nav aria-label={strings.appSubtitle}>
        <TileGrid>
          <Tile to={`/klasy/${classId}/dzien`} icon="today">
            {t.today}
          </Tile>
          <Tile to={`/klasy/${classId}/oceny`} icon="grades">
            {t.gradebookLink}
          </Tile>
          <Tile to={`/klasy/${classId}/plan`} icon="timetable">
            {t.timetableLink}
          </Tile>
          <Tile to={`/klasy/${classId}/prace-domowe`} icon="homework">
            {o.homeworkLink}
          </Tile>
          <Tile to={`/klasy/${classId}/sprawdziany`} icon="tests">
            {o.assessmentsLink}
          </Tile>
          <Tile to={`/klasy/${classId}/wiadomosc`} icon="message" tone="white">
            {o.messageLink}
          </Tile>
          <Tile to={`/klasy/${classId}/koniec-roku`} icon="year" tone="white">
            {y.yearLink}
          </Tile>
        </TileGrid>
      </nav>
      <section className="space-y-4" aria-labelledby="roster-title">
        <h3 id="roster-title" className="text-2xl font-bold">
          {strings.rosterTitle}
        </h3>
        {roster.length === 0 ? (
          <p className="text-xl">{strings.rosterEmpty}</p>
        ) : (
          <ul className="space-y-3" data-testid="roster">
            {roster.map((entry) => (
              <li key={entry.enrollment.id} className="flex items-stretch gap-2">
                <Link
                  to={`/klasy/${classId}/uczniowie/${entry.enrollment.id}`}
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-2xl border-2 border-black bg-white p-3 text-xl font-bold text-black focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-2xl">
                    {entry.enrollment.registerNumber}
                  </span>
                  <span>
                    {entry.student.lastName} {entry.student.firstName}
                  </span>
                </Link>
                <Button
                  variant="outline"
                  className="shrink-0 px-3"
                  aria-label={`${strings.editStudent}: ${entry.student.lastName} ${entry.student.firstName}`}
                  onClick={() => {
                    setEditing(entry);
                    setShowForm(true);
                  }}
                >
                  <Icon name="edit" className="size-6" />
                  {strings.editStudent}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <AddToggle label={strings.newStudent} open={showForm} onOpenChange={setShowForm}>
          <StudentForm
            key={editing ? editing.enrollment.id : `new-${formKey}`}
            classId={classId}
            editing={editing}
            onDone={done}
            onCancel={() => {
              setEditing(null);
              setShowForm(false);
            }}
          />
        </AddToggle>
      </section>
      <SubjectsSection classId={classId} />
    </main>
  );
}
