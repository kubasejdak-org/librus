import { useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { AddToggle, PageTitle } from "@/components/ui/nav";
import { validateRequiredName } from "@/features/school/validation";
import { createClass, listClasses } from "@/infrastructure/database/schoolRepository";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

const CLASS_NUMBERS = Array.from({ length: 9 }, (_, index) => String(index + 1));
const CLASS_LETTERS = [..."ABCDEFGHI"];

function ClassNameGrid({
  label,
  choices,
  value,
  onChange,
  disabled,
}: {
  label: string;
  choices: string[];
  value: string;
  onChange: (choice: string) => void;
  disabled: boolean;
}) {
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-3 gap-1">
        {choices.map((choice) => (
          <label key={choice} className="relative cursor-pointer">
            <input
              type="radio"
              name={label}
              value={choice}
              checked={value === choice}
              onChange={() => onChange(choice)}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="flex min-h-[48px] items-center justify-center rounded-lg border border-theme-line/50 bg-theme-soft font-semibold text-on-theme-soft peer-checked:border-theme-line peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              {choice}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function HomePage() {
  const { db, settings } = useApp();
  const [name, setName] = useState("");
  const [gridMode, setGridMode] = useState(false);
  const [number, setNumber] = useState("");
  const [letter, setLetter] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(name !== "" || number !== "" || letter !== "" || saving);

  const {
    data: classes,
    failed,
    reload,
  } = useLoad(() => listClasses(db, settings.activeYearId), [db, settings.activeYearId]);
  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!classes) return <p>{strings.loading}</p>;

  const closeForm = () => {
    setOpen(false);
    setError(null);
    setName("");
    setNumber("");
    setLetter("");
    setGridMode(false);
  };

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (saving || (gridMode && (!number || !letter))) return;
    const valid = validateRequiredName(gridMode ? number + letter : name, strings.classNameRequired);
    if (!valid.ok) {
      setError(valid.error);
      return;
    }
    setSaving(true);
    try {
      await createClass(db, settings.activeYearId, valid.value);
      reload();
      closeForm();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="space-y-8">
      <div>
        <PageTitle icon="classes">{strings.classesTitle}</PageTitle>
      </div>
      {classes.length === 0 ? (
        <p className="text-xl">{strings.noClasses}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3" data-testid="class-list">
          {classes.map((item) => (
            <li key={item.id}>
              <Link
                className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-theme-line bg-theme-soft text-3xl font-semibold text-on-theme-soft shadow-xs focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black"
                to={`/klasy/${item.id}`}
              >
                <Icon name="classes" className="size-12" />
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <AddToggle label={strings.newClass} open={open} onOpenChange={setOpen}>
        <form className="space-y-3 rounded-xl border border-theme-line/50 p-3" onSubmit={onSubmit}>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="compact"
              className="px-1 text-center"
              variant={gridMode ? "outline" : "default"}
              aria-pressed={!gridMode}
              disabled={saving}
              onClick={() => {
                setGridMode(false);
                setError(null);
              }}
            >
              {strings.enterClassName}
            </Button>
            <Button
              type="button"
              size="compact"
              className="px-1 text-center"
              variant={gridMode ? "default" : "outline"}
              aria-pressed={gridMode}
              disabled={saving}
              onClick={() => {
                const standardName = /^([1-9])([A-I])$/.exec(name.trim().toUpperCase());
                if (standardName && !number && !letter) {
                  setNumber(standardName[1]);
                  setLetter(standardName[2]);
                }
                setGridMode(true);
                setError(null);
              }}
            >
              {strings.chooseClassName}
            </Button>
          </div>
          {gridMode ? (
            <div className="grid gap-3 min-[400px]:grid-cols-2">
              <ClassNameGrid
                label={strings.classNumber}
                choices={CLASS_NUMBERS}
                value={number}
                onChange={setNumber}
                disabled={saving}
              />
              <ClassNameGrid
                label={strings.classLetter}
                choices={CLASS_LETTERS}
                value={letter}
                onChange={setLetter}
                disabled={saving}
              />
            </div>
          ) : (
            <div className="space-y-1">
              <label className="block text-sm font-semibold" htmlFor="class-name">
                {strings.className}
              </label>
              <input
                id="class-name"
                className="min-h-12 w-full rounded-lg border border-neutral-400 px-3 text-base"
                placeholder={strings.classNameHint}
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={saving}
              />
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="compact" disabled={saving || (gridMode && (!number || !letter))}>
              {strings.addClass}
            </Button>
            <Button type="button" variant="outline" size="compact" disabled={saving} onClick={closeForm}>
              {strings.cancel}
            </Button>
          </div>
        </form>
      </AddToggle>
    </main>
  );
}
