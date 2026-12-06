import { useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { BackLink } from "@/components/ui/nav";
import { ListEmpty, RecordList } from "@/components/ui/record-list";
import type { CatalogSubject } from "@/features/school/types";
import { getClass } from "@/infrastructure/database/schoolRepository";
import {
  createCatalogSubject,
  listSubjectCatalog,
  listSubjects,
  setCatalogSubjectArchived,
  setClassSubject,
} from "@/infrastructure/database/subjectRepository";
import { diaryStrings } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { ArchiveList } from "./ArchiveList";
import { RemoveDialog } from "./RemoveDialog";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

export function SubjectsPage() {
  const { db } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CatalogSubject | null>(null);
  const { data, failed, reload } = useLoad(async () => {
    const [active, archived] = await Promise.all([listSubjectCatalog(db), listSubjectCatalog(db, true)]);
    return { active, archived };
  }, [db]);
  useUnsavedForm(name !== "" || busy);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;

  const closeForm = () => {
    setAdding(false);
    setName("");
    setError(null);
  };

  const add = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await createCatalogSubject(db, name);
      reload();
      closeForm();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{strings.subjectsTitle}</h1>
        <Button type="button" size="compact" disabled={adding} onClick={() => setAdding(true)}>
          <Icon name="plus" className="size-4" />
          {strings.add}
        </Button>
      </header>
      {adding && (
        <form className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4" onSubmit={add}>
          <label htmlFor="subject-name" className="block text-sm font-semibold">
            {strings.subjectName}
          </label>
          <input
            id="subject-name"
            className="min-h-12 w-full rounded-lg border border-neutral-400 bg-white px-3 text-base"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={busy}
            autoFocus
          />
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="compact" disabled={busy}>
              {strings.save}
            </Button>
            <Button type="button" size="compact" variant="outline" disabled={busy} onClick={closeForm}>
              {strings.cancel}
            </Button>
          </div>
        </form>
      )}
      {data.active.length ? (
        <RecordList testId="subject-catalog">
          {data.active.map((subject) => (
            <li key={subject.id} className="flex items-center justify-between gap-2 px-2 py-1 text-sm font-medium">
              <span className="px-1 wrap-anywhere">{subject.name}</span>
              <Button
                type="button"
                variant="outline"
                size="compact"
                className="size-[48px] min-h-[48px] shrink-0 border-transparent px-0"
                aria-label={`${strings.remove} ${subject.name}`}
                onClick={() => setRemoving(subject)}
              >
                <Icon name="trash" className="size-4" />
              </Button>
            </li>
          ))}
        </RecordList>
      ) : (
        <ListEmpty>{strings.subjectCatalogEmpty}</ListEmpty>
      )}
      <ArchiveList
        label={strings.archivedSubjects}
        items={data.archived}
        onRestore={async (id) => {
          await setCatalogSubjectArchived(db, id, false);
          reload();
        }}
      />
      {removing && (
        <RemoveDialog
          title={`${strings.remove} ${removing.name}?`}
          note={strings.removeSubjectNote}
          onConfirm={async () => {
            await setCatalogSubjectArchived(db, removing.id, true);
            reload();
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </main>
  );
}

export function ClassSubjectsPage() {
  const { classId = "" } = useParams();
  return <ClassSubjects key={classId} classId={classId} />;
}

function ClassSubjects({ classId }: { classId: string }) {
  const { db } = useApp();
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data, failed } = useLoad(async () => {
    const [schoolClass, catalog, assigned] = await Promise.all([
      getClass(db, classId),
      listSubjectCatalog(db),
      listSubjects(db, classId),
    ]);
    return { schoolClass, catalog, selected: new Set(assigned.map((subject) => subject.catalogId)) };
  }, [db, classId]);
  useUnsavedForm(saving);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;
  const { schoolClass, catalog, selected } = data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;

  const change = async (id: string, checked: boolean) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await setClassSubject(db, classId, id, checked);
      setChanges((previous) => ({ ...previous, [id]: checked }));
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="space-y-4">
      <BackLink to={`/klasy/${classId}`} compact>
        {diaryStrings.backToClass}
      </BackLink>
      <header className="space-y-1">
        <p className="text-sm text-neutral-600">
          {strings.className_} {schoolClass.name}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{strings.subjectsTitle}</h1>
      </header>
      {error && <p role="alert">{error}</p>}
      {catalog.length ? (
        <RecordList testId="subject-list">
          {catalog.map((subject) => (
            <li key={subject.id} className="px-2 py-1">
              <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-lg px-1 text-sm font-medium">
                <span className="wrap-anywhere">{subject.name}</span>
                <span className="relative grid size-[48px] shrink-0 place-items-center">
                  <input
                    type="checkbox"
                    checked={changes[subject.id] ?? selected.has(subject.id)}
                    aria-disabled={saving}
                    onChange={(event) => void change(subject.id, event.target.checked)}
                    className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                  <span className="grid size-8 place-items-center rounded-lg border border-theme-line bg-theme-soft text-transparent peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-black">
                    <Icon name="present" className="size-4" />
                  </span>
                </span>
              </label>
            </li>
          ))}
        </RecordList>
      ) : (
        <ListEmpty>{strings.subjectCatalogEmpty}</ListEmpty>
      )}
      <Button asChild size="compact" variant="outline">
        <Link to="/przedmioty">{strings.subjectCatalogLink}</Link>
      </Button>
    </main>
  );
}
