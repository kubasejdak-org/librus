import { useEffect, useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import type { SchoolClass } from "@/features/school/types";
import { validateRequiredName } from "@/features/school/validation";
import { createClass, DomainError, listClasses } from "@/infrastructure/database/schoolRepository";
import { yearStrings } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

export function HomePage() {
  const { db, settings } = useApp();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [name, setName] = useState("");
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
    } catch (caught) {
      setError(caught instanceof DomainError ? caught.message : strings.genericError);
    }
  };

  return (
    <main className="space-y-6">
      <h2 className="text-2xl font-bold">{strings.classesTitle}</h2>
      {classes.length === 0 ? (
        <p className="text-lg">{strings.noClasses}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="class-list">
          {classes.map((item) => (
            <li key={item.id}>
              <Link
                className="flex min-h-20 items-center justify-center rounded-md bg-primary text-2xl font-bold"
                to={`/klasy/${item.id}`}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block text-lg font-semibold" htmlFor="class-name">
          {strings.className}
        </label>
        <input
          id="class-name"
          className="min-h-12 w-full rounded-md border-2 border-black px-3 text-lg"
          placeholder={strings.classNameHint}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <Button type="submit">{strings.addClass}</Button>
      </form>
      {classes.length > 0 && (
        <Button asChild variant="outline">
          <Link to="/nowy-rok">{yearStrings.nextYearLink}</Link>
        </Button>
      )}
    </main>
  );
}
