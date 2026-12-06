import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton, SelectField, TextField } from "@/components/ui/fields";
import { formatDatePl, toDateString } from "@/features/diary/dates";
import { formatSigned, totalPoints } from "@/features/year/rules";
import { CONDUCT_GRADES, type ConductGrade, type PromotionChoice } from "@/features/year/types";
import { certificateDocument, tripCardDocument } from "@/infrastructure/pdf/documents";
import { downloadPdf } from "@/infrastructure/pdf/generate";
import {
  addPoints,
  deletePoints,
  listFinalConducts,
  listFinalGrades,
  listPoints,
  listPromotions,
  setFinalConduct,
  setFinalGrade,
  setPromotion,
} from "@/infrastructure/database/yearRepository";
import { getSession, getYear } from "@/infrastructure/database/schoolRepository";
import type { RosterEntry, Subject } from "@/features/school/types";
import { yearStrings as t } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";

interface YearData {
  grades: { enrollmentId: string; subjectId: string; value: number }[];
  conducts: { enrollmentId: string; conduct: ConductGrade }[];
  points: { id: string; enrollmentId: string; date: string; amount: number; reason: string }[];
  promotions: { enrollmentId: string; decision: PromotionChoice }[];
  schoolName: string;
  yearLabel: string;
}

function PointsBlock({ entry, data, onChanged }: { entry: RosterEntry; data: YearData; onChanged: () => void }) {
  const { db } = useApp();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(amount !== "" || reason !== "");
  const mine = data.points.filter((item) => item.enrollmentId === entry.enrollment.id);
  const id = entry.enrollment.id;

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      await addPoints(db, id, { date: toDateString(new Date()), amount, reason });
      setAmount("");
      setReason("");
      setError(null);
      onChanged();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-lg font-bold" data-testid={`points-total-${entry.enrollment.registerNumber}`}>
        {t.pointsTotal}: {totalPoints(mine)}
      </p>
      {mine.length === 0 && <p>{t.noPoints}</p>}
      <ul>
        {mine.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 text-lg">
            <span>
              {formatSigned(item.amount)} {item.reason} ({formatDatePl(item.date)})
            </span>
            <DeleteButton
              label={t.delete}
              confirmLabel={t.confirmDelete}
              cancelLabel={strings.cancel}
              onConfirm={async () => {
                await deletePoints(db, item.id);
                onChanged();
              }}
            />
          </li>
        ))}
      </ul>
      <form className="space-y-2" onSubmit={onSubmit}>
        <TextField id={`points-amount-${id}`} label={t.pointAmount} value={amount} onChange={setAmount} />
        <TextField id={`points-reason-${id}`} label={t.pointReason} value={reason} onChange={setReason} />
        {error && <p role="alert">{error}</p>}
        <Button type="submit">{t.addPoints}</Button>
      </form>
    </div>
  );
}

function StudentYear({
  entry,
  subjects,
  className,
  data,
  onChanged,
}: {
  entry: RosterEntry;
  subjects: Subject[];
  className: string;
  data: YearData;
  onChanged: () => void;
}) {
  const { db } = useApp();
  const [error, setError] = useState<string | null>(null);
  const id = entry.enrollment.id;
  const name = `${entry.student.lastName} ${entry.student.firstName}`;
  const gradeOf = (subjectId: string) =>
    data.grades.find((item) => item.enrollmentId === id && item.subjectId === subjectId)?.value;
  const certificateSubjects = subjects.filter((subject) => !subject.archivedAt || gradeOf(subject.id) !== undefined);
  const conduct = data.conducts.find((item) => item.enrollmentId === id)?.conduct ?? "";
  const decision = data.promotions.find((item) => item.enrollmentId === id)?.decision ?? "";

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setError(null);
      onChanged();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const onCertificate = () =>
    run(() =>
      downloadPdf(
        certificateDocument({
          schoolName: data.schoolName,
          yearLabel: data.yearLabel,
          className,
          grades: certificateSubjects.map((subject) => ({ subject: subject.name, value: gradeOf(subject.id) ?? null })),
          conduct: conduct || null,
          points: totalPoints(data.points.filter((item) => item.enrollmentId === id)),
        }),
        `swiadectwo-${entry.enrollment.registerNumber}.pdf`,
      ),
    );

  return (
    <section className="space-y-3 rounded-2xl border-2 border-black p-4" aria-label={name}>
      <h3 className="text-xl font-bold">
        {entry.enrollment.registerNumber}. {name}
      </h3>
      <fieldset className="space-y-2">
        <legend className="text-lg font-semibold">{t.finalGrades}</legend>
        {certificateSubjects.map((subject) => (
          <SelectField
            key={subject.id}
            id={`final-${id}-${subject.id}`}
            label={`${t.finalGrade}: ${subject.name}`}
            value={String(gradeOf(subject.id) ?? "")}
            onChange={(value) => run(() => setFinalGrade(db, id, subject.id, value ? Number(value) : null))}
          >
            <option value="">{t.noFinalGrade}</option>
            {[1, 2, 3, 4, 5, 6].map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </SelectField>
        ))}
      </fieldset>
      <SelectField
        id={`conduct-${id}`}
        label={`${t.conduct}: ${name}`}
        value={conduct}
        onChange={(value) => run(() => setFinalConduct(db, id, (value || null) as ConductGrade | null))}
      >
        <option value="">{t.noConduct}</option>
        {CONDUCT_GRADES.map((grade) => (
          <option key={grade} value={grade}>
            {grade}
          </option>
        ))}
      </SelectField>
      <PointsBlock entry={entry} data={data} onChanged={onChanged} />
      <SelectField
        id={`promotion-${id}`}
        label={`${t.promotion}: ${name}`}
        value={decision}
        onChange={(value) => run(() => setPromotion(db, id, (value || null) as PromotionChoice | null))}
      >
        <option value="">{t.noDecision}</option>
        <option value="promote">{t.promote}</option>
        <option value="repeat">{t.repeat}</option>
      </SelectField>
      {error && <p role="alert">{error}</p>}
      <Button variant="outline" onClick={onCertificate} aria-label={`${t.certificate}: ${name}`}>
        {t.certificate}
      </Button>
    </section>
  );
}

export function YearPage() {
  const { classId = "" } = useParams();
  const { db, settings } = useApp();
  const classData = useClassData(classId);
  const year = useLoad(async () => {
    const roster = classData.data?.roster ?? [];
    const ids = roster.map((entry) => entry.enrollment.id);
    const [grades, conducts, points, promotions, session, schoolYear] = await Promise.all([
      listFinalGrades(db, ids),
      listFinalConducts(db, ids),
      listPoints(db, ids),
      listPromotions(db, ids),
      getSession(db, settings.activeSessionId),
      getYear(db, settings.activeYearId),
    ]);
    return {
      grades,
      conducts,
      points,
      promotions,
      schoolName: session?.name ?? "",
      yearLabel: schoolYear?.label ?? "",
    } satisfies YearData;
  }, [db, classData.data, settings.activeSessionId, settings.activeYearId]);
  const [pdfError, setPdfError] = useState<string | null>(null);

  if (!classData.data || !year.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.yearTitle} – {schoolClass.name}
      </h2>
      <p>{t.decisionNote}</p>
      <Button
        variant="outline"
        onClick={() =>
          downloadPdf(tripCardDocument(), "karta-wycieczki.pdf").then(
            () => setPdfError(null),
            () => setPdfError(t.pdfError),
          )
        }
      >
        {t.tripCard}
      </Button>
      {pdfError && <p role="alert">{pdfError}</p>}
      {roster.length === 0 && <p>{t.noStudents}</p>}
      {roster.map((entry) => (
        <StudentYear
          key={entry.enrollment.id}
          entry={entry}
          subjects={subjects}
          className={schoolClass.name}
          data={year.data!}
          onChanged={year.reload}
        />
      ))}
    </main>
  );
}
