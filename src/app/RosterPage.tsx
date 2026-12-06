import { useState, type SyntheticEvent } from "react";
import { useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { BackLink } from "@/components/ui/nav";
import type { RosterEntry } from "@/features/school/types";
import { parseRegisterNumber, validateRequiredName } from "@/features/school/validation";
import {
  addStudent,
  getClass,
  listRoster,
  setEnrollmentArchived,
  suggestRegisterNumber,
  updateStudent,
} from "@/infrastructure/database/schoolRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { RemoveDialog } from "./RemoveDialog";
import { ArchiveList } from "./ArchiveList";
import { RosterList } from "./RosterList";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

const inputClass = "min-h-12 w-full rounded-lg border border-neutral-400 bg-white px-3 text-base";

function StudentForm({
  classId,
  editing,
  suggestedNumber,
  onDone,
  onCancel,
}: {
  classId: string;
  editing: RosterEntry | null;
  suggestedNumber: number | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { db } = useApp();
  const initialNumber = editing?.enrollment.registerNumber ?? suggestedNumber;
  const [registerNumber, setRegisterNumber] = useState(initialNumber === null ? "" : String(initialNumber));
  const [lastName, setLastName] = useState(editing?.student.lastName ?? "");
  const [firstName, setFirstName] = useState(editing?.student.firstName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useUnsavedForm(
    editing !== null || registerNumber !== String(suggestedNumber ?? "") || lastName !== "" || firstName !== "",
  );

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const number = parseRegisterNumber(registerNumber);
    const last = validateRequiredName(lastName, strings.lastNameRequired);
    const first = validateRequiredName(firstName, strings.firstNameRequired);
    if (!number.ok) return setError(number.error);
    if (!last.ok) return setError(last.error);
    if (!first.ok) return setError(first.error);
    const input = { registerNumber: number.value, lastName: last.value, firstName: first.value };
    setSaving(true);
    try {
      if (editing) await updateStudent(db, editing.enrollment.id, input);
      else await addStudent(db, classId, input);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
      setSaving(false);
    }
  };

  return (
    <form className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4" onSubmit={onSubmit}>
      <h2 className="text-base font-semibold">
        {editing
          ? `${strings.editStudent} ${editing.student.lastName} ${editing.student.firstName}`
          : strings.newStudent}
      </h2>
      <label className="block text-sm font-semibold" htmlFor="student-number">
        {strings.registerNumber}
      </label>
      <input
        id="student-number"
        className={inputClass}
        inputMode="numeric"
        autoFocus={editing !== null}
        value={registerNumber}
        onChange={(event) => setRegisterNumber(event.target.value)}
      />
      <label className="block text-sm font-semibold" htmlFor="student-last-name">
        {strings.lastName}
      </label>
      <input
        id="student-last-name"
        className={inputClass}
        autoFocus={editing === null}
        value={lastName}
        onChange={(event) => setLastName(event.target.value)}
      />
      <label className="block text-sm font-semibold" htmlFor="student-first-name">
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
        <Button type="submit" size="compact" disabled={saving}>
          {strings.save}
        </Button>
        <Button type="button" size="compact" variant="outline" disabled={saving} onClick={onCancel}>
          {strings.cancel}
        </Button>
      </div>
    </form>
  );
}

export function RosterPage() {
  const { classId = "" } = useParams();
  return <RosterManagement key={classId} classId={classId} />;
}

function RosterManagement({ classId }: { classId: string }) {
  const { db } = useApp();
  const [form, setForm] = useState<RosterEntry | "new" | null>(null);
  const [removing, setRemoving] = useState<RosterEntry | null>(null);
  const { data, failed, reload } = useLoad(async () => {
    const [schoolClass, roster, archived, suggestedNumber] = await Promise.all([
      getClass(db, classId),
      listRoster(db, classId),
      listRoster(db, classId, true),
      suggestRegisterNumber(db, classId),
    ]);
    return { schoolClass, roster, archived, suggestedNumber };
  }, [db, classId]);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, archived, suggestedNumber } = data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;

  const fullName = ({ student }: RosterEntry) => `${student.lastName} ${student.firstName}`;
  return (
    <main className="space-y-4">
      <BackLink to={`/klasy/${classId}`} compact>
        {t.backToClass}
      </BackLink>
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm wrap-anywhere text-neutral-600">
            {strings.className_} {schoolClass.name}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{strings.rosterTitle}</h1>
        </div>
        <Button
          type="button"
          size="compact"
          className="shrink-0"
          disabled={form !== null}
          onClick={() => setForm("new")}
        >
          <Icon name="plus" className="size-4" />
          {strings.add}
        </Button>
      </header>
      {form && (
        <StudentForm
          classId={classId}
          editing={form === "new" ? null : form}
          suggestedNumber={suggestedNumber}
          onCancel={() => setForm(null)}
          onDone={() => {
            setForm(null);
            reload();
          }}
        />
      )}
      <RosterList
        roster={roster}
        actions={(entry) => (
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              size="compact"
              variant="outline"
              className="size-[48px] min-h-[48px] border-transparent px-0 sm:w-auto sm:px-2"
              aria-label={`${strings.editStudent} ${fullName(entry)}`}
              title={strings.editStudent}
              disabled={form !== null}
              onClick={() => setForm(entry)}
            >
              <Icon name="edit" className="size-4" />
              <span className="hidden sm:inline">{strings.editStudent}</span>
            </Button>
            <Button
              type="button"
              size="compact"
              variant="outline"
              className="size-[48px] min-h-[48px] border-transparent px-0"
              aria-label={`${strings.remove} ${fullName(entry)}`}
              title={strings.remove}
              disabled={form !== null}
              onClick={() => setRemoving(entry)}
            >
              <Icon name="trash" className="size-4" />
            </Button>
          </div>
        )}
      />
      <ArchiveList
        label={strings.archivedStudents}
        items={archived.map((entry) => ({ id: entry.enrollment.id, name: fullName(entry) }))}
        onRestore={async (id) => {
          await setEnrollmentArchived(db, id, false);
          reload();
        }}
      />
      {removing && (
        <RemoveDialog
          title={`${strings.removeStudent} ${fullName(removing)}?`}
          note={strings.removeStudentNote}
          onConfirm={async () => {
            await setEnrollmentArchived(db, removing.enrollment.id, true);
            reload();
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </main>
  );
}
