import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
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

const inputClass = "min-h-12 w-full rounded-md border-2 border-black px-3 text-lg";

function errorMessage(error: unknown) {
  return error instanceof DomainError ? error.message : strings.genericError;
}

function StudentForm({
  classId,
  editing,
  onDone,
}: {
  classId: string;
  editing: RosterEntry | null;
  onDone: () => void;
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
    <form className="space-y-3 rounded-md border-2 border-black p-4" onSubmit={onSubmit}>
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
      <div className="flex gap-3">
        <Button type="submit">{editing ? strings.saveStudent : strings.addStudent}</Button>
        {editing && (
          <Button type="button" variant="outline" onClick={onDone}>
            {strings.cancel}
          </Button>
        )}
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
      refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="subjects-title">
      <h3 id="subjects-title" className="text-xl font-bold">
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
        <Button type="submit">{strings.addSubject}</Button>
      </form>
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
    setFormKey((value) => value + 1);
    refreshRoster();
  };

  return (
    <main className="space-y-6">
      <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
        {strings.back}
      </Link>
      <h2 className="text-2xl font-bold">
        {strings.className_} {schoolClass.name}
      </h2>
      <nav aria-label={strings.appSubtitle} className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to={`/klasy/${classId}/dzien`}>{t.today}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/oceny`}>{t.gradebookLink}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/plan`}>{t.timetableLink}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/prace-domowe`}>{o.homeworkLink}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/sprawdziany`}>{o.assessmentsLink}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/wiadomosc`}>{o.messageLink}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={`/klasy/${classId}/koniec-roku`}>{y.yearLink}</Link>
        </Button>
      </nav>
      <section className="space-y-3" aria-labelledby="roster-title">
        <h3 id="roster-title" className="text-xl font-bold">
          {strings.rosterTitle}
        </h3>
        {roster.length === 0 ? (
          <p>{strings.rosterEmpty}</p>
        ) : (
          <table className="w-full text-left text-lg" data-testid="roster">
            <thead>
              <tr>
                <th scope="col">{strings.registerNumber}</th>
                <th scope="col">{strings.lastName}</th>
                <th scope="col">{strings.firstName}</th>
                <th scope="col">{strings.className_}</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {roster.map((entry) => (
                <tr key={entry.enrollment.id}>
                  <td>{entry.enrollment.registerNumber}</td>
                  <td>
                    <Link className="underline" to={`/klasy/${classId}/uczniowie/${entry.enrollment.id}`}>
                      {entry.student.lastName}
                    </Link>
                  </td>
                  <td>{entry.student.firstName}</td>
                  <td>{schoolClass.name}</td>
                  <td>
                    <Button
                      variant="outline"
                      aria-label={`${strings.editStudent}: ${entry.student.lastName} ${entry.student.firstName}`}
                      onClick={() => setEditing(entry)}
                    >
                      {strings.editStudent}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <StudentForm
          key={editing ? editing.enrollment.id : `new-${formKey}`}
          classId={classId}
          editing={editing}
          onDone={done}
        />
      </section>
      <SubjectsSection classId={classId} />
    </main>
  );
}
