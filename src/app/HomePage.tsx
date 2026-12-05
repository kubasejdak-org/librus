import { useEffect, useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { AddToggle, PageTitle } from "@/components/ui/nav";
import type { SchoolClass } from "@/features/school/types";
import { validateRequiredName } from "@/features/school/validation";
import { createClass, DomainError, listClasses } from "@/infrastructure/database/schoolRepository";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

export function HomePage() {
  const { db, settings } = useApp();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(name.length > 0);

  useEffect(() => {
    listClasses(db, settings.activeYearId).then(setClasses, () => setError(strings.genericError));
  }, [db, settings.activeYearId]);

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const valid = validateRequiredName(name, strings.classNameRequired);
    if (!valid.ok) {
      setError(valid.error);
      return;
    }
    try {
      await createClass(db, settings.activeYearId, valid.value);
      setClasses(await listClasses(db, settings.activeYearId));
      setName("");
      setError(null);
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof DomainError ? caught.message : strings.genericError);
    }
  };

  return (
    <main className="space-y-8">
      <div>
        <PageTitle icon="classes">{strings.classesTitle}</PageTitle>
        <p className="text-lg">{strings.appSubtitle}</p>
      </div>
      {classes.length === 0 ? (
        <p className="text-xl">{strings.noClasses}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3" data-testid="class-list">
          {classes.map((item) => (
            <li key={item.id}>
              <Link
                className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-black bg-primary text-4xl font-bold text-black focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black"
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
        <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
          <label className="block text-xl font-semibold" htmlFor="class-name">
            {strings.className}
          </label>
          <input
            id="class-name"
            className="min-h-14 w-full rounded-xl border-2 border-black px-3 text-xl"
            placeholder={strings.classNameHint}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="submit">{strings.addClass}</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setName("");
                setError(null);
                setOpen(false);
              }}
            >
              {strings.cancel}
            </Button>
          </div>
        </form>
      </AddToggle>
    </main>
  );
}
