import { useState, type SyntheticEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/fields";
import type { RosterEntry, SchoolClass } from "@/features/school/types";
import { planTransition } from "@/features/year/rules";
import { getYear, listClasses, listRoster } from "@/infrastructure/database/schoolRepository";
import { listPromotions, startNextYear } from "@/infrastructure/database/yearRepository";
import { yearStrings as t } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

type Choice = "promote" | "repeat" | "leave" | "";

function shiftYear(date: string): string {
  return `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`;
}

function Wizard({
  classes,
  rosters,
  initialChoices,
  year,
}: {
  classes: SchoolClass[];
  rosters: RosterEntry[][];
  initialChoices: Record<string, Choice>;
  year: { label: string; startDate: string; endDate: string };
}) {
  const { db, reloadSettings } = useApp();
  const navigate = useNavigate();
  const [label, setLabel] = useState(() =>
    year.label.replace(/\d{4}\/\d{4}/, (m) => `${Number(m.slice(0, 4)) + 1}/${Number(m.slice(5)) + 1}`),
  );
  const [start, setStart] = useState(shiftYear(year.startDate));
  const [end, setEnd] = useState(shiftYear(year.endDate));
  const [newNames, setNewNames] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, Choice>>(initialChoices);
  const [copySubjects, setCopySubjects] = useState(true);
  const [copyTimetable, setCopyTimetable] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(!confirming);

  const allChosen = rosters.flat().every((entry) => choices[entry.enrollment.id]);

  const onSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!allChosen) return setError(t.chooseAll);
    const plan = planTransition(
      classes,
      newNames,
      rosters.flat().map((entry) => ({
        enrollmentId: entry.enrollment.id,
        studentId: entry.student.id,
        classId: entry.enrollment.classId,
        registerNumber: entry.enrollment.registerNumber,
        choice: choices[entry.enrollment.id] as "promote" | "repeat" | "leave",
      })),
    );
    if (!plan.ok) return setError(plan.error);
    setError(null);
    setConfirming(true);
  };

  const onConfirm = async () => {
    try {
      await startNextYear(db, {
        label,
        startDate: start,
        endDate: end,
        promotedClassNames: newNames,
        choices: choices as Record<string, "promote" | "repeat" | "leave">,
        copySubjects,
        copyTimetable: copySubjects && copyTimetable,
      });
      await reloadSettings();
      navigate("/");
    } catch (caught) {
      setConfirming(false);
      setError(describeError(caught));
    }
  };

  if (confirming) {
    return (
      <div className="space-y-3 rounded-md border-2 border-black p-4" role="alertdialog" aria-label={t.confirmTitle}>
        <h3 className="text-xl font-bold">{t.confirmTitle}</h3>
        <p className="text-lg">{t.confirmBody}</p>
        <div className="flex gap-3">
          <Button onClick={onConfirm}>{t.confirmYes}</Button>
          <Button variant="outline" onClick={() => setConfirming(false)}>
            {strings.cancel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <TextField id="next-label" label={t.yearLabel} value={label} onChange={setLabel} />
      <TextField id="next-start" label={t.yearStart} type="date" value={start} onChange={setStart} />
      <TextField id="next-end" label={t.yearEnd} type="date" value={end} onChange={setEnd} />
      {classes.map((schoolClass, index) => (
        <section
          key={schoolClass.id}
          className="space-y-3 rounded-md border-2 border-black p-4"
          aria-label={schoolClass.name}
        >
          <h3 className="text-xl font-bold">
            {t.studentsOfClass} {schoolClass.name}
          </h3>
          <TextField
            id={`new-class-${schoolClass.id}`}
            label={`${t.newClassFor} ${schoolClass.name}`}
            value={newNames[schoolClass.id] ?? ""}
            onChange={(value) => setNewNames({ ...newNames, [schoolClass.id]: value })}
          />
          {rosters[index].map((entry) => (
            <SelectField
              key={entry.enrollment.id}
              id={`choice-${entry.enrollment.id}`}
              label={`${entry.student.lastName} ${entry.student.firstName}`}
              value={choices[entry.enrollment.id] ?? ""}
              onChange={(value) => setChoices({ ...choices, [entry.enrollment.id]: value as Choice })}
            >
              <option value="">{t.chooseDecision}</option>
              <option value="promote">{t.promote}</option>
              <option value="repeat">{t.repeat}</option>
              <option value="leave">{t.leave}</option>
            </SelectField>
          ))}
        </section>
      ))}
      <label className="flex min-h-12 items-center gap-3 text-lg">
        <input
          type="checkbox"
          className="size-6"
          checked={copySubjects}
          onChange={(e) => setCopySubjects(e.target.checked)}
        />
        {t.copySubjects}
      </label>
      <label className="flex min-h-12 items-center gap-3 text-lg">
        <input
          type="checkbox"
          className="size-6"
          checked={copySubjects && copyTimetable}
          disabled={!copySubjects}
          onChange={(e) => setCopyTimetable(e.target.checked)}
        />
        {t.copyTimetable}
      </label>
      {error && <p role="alert">{error}</p>}
      <Button type="submit">{t.start}</Button>
    </form>
  );
}

export function NextYearPage() {
  const { db, settings } = useApp();
  const data = useLoad(async () => {
    const [classes, year] = await Promise.all([
      listClasses(db, settings.activeYearId),
      getYear(db, settings.activeYearId),
    ]);
    const rosters = await Promise.all(classes.map((item) => listRoster(db, item.id)));
    const promotions = await listPromotions(
      db,
      rosters.flat().map((entry) => entry.enrollment.id),
    );
    const initialChoices: Record<string, Choice> = {};
    for (const promotion of promotions) initialChoices[promotion.enrollmentId] = promotion.decision;
    return { classes, rosters, year, initialChoices };
  }, [db, settings.activeYearId]);

  if (!data.data) return <p>{strings.loading}</p>;
  const { classes, rosters, year, initialChoices } = data.data;

  return (
    <main className="space-y-6">
      <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
        {strings.navHome}
      </Link>
      <h2 className="text-2xl font-bold">{t.nextYearTitle}</h2>
      <p>{t.nextYearIntro}</p>
      {classes.length === 0 || !year ? (
        <p>{t.noClassesToMove}</p>
      ) : (
        <Wizard classes={classes} rosters={rosters} initialChoices={initialChoices} year={year} />
      )}
    </main>
  );
}
