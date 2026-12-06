import { BackLink } from "@/components/ui/nav";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/fields";
import { formatDatePl } from "@/features/diary/dates";
import { ATTENDANCE_LABELS, countAttendance, groupBy } from "@/features/diary/rules";
import {
  deleteBehavior,
  listEnrollmentAttendance,
  listEnrollmentBehavior,
  listEnrollmentGrades,
} from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { organizationStrings as o } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { BehaviorForm } from "./BehaviorForm";
import { GradeForm } from "./GradeForm";
import { GradeList } from "./GradeList";
import { useApp } from "./context";
import { useClassData } from "./useClassData";
import { useLoad } from "./useLoad";

export function StudentPage() {
  const { classId = "", enrollmentId = "" } = useParams();
  const { db } = useApp();
  const classData = useClassData(classId);
  const details = useLoad(async () => {
    const [grades, attendance, behavior] = await Promise.all([
      listEnrollmentGrades(db, enrollmentId),
      listEnrollmentAttendance(db, enrollmentId),
      listEnrollmentBehavior(db, enrollmentId),
    ]);
    return { grades, attendance, behavior };
  }, [db, enrollmentId]);
  const [editingBehavior, setEditingBehavior] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !details.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects, activeSubjects } = classData.data;
  const entry = roster.find((item) => item.enrollment.id === enrollmentId);
  if (!schoolClass || !entry) return <p>{t.studentNotFound}</p>;
  const { grades, attendance, behavior } = details.data;
  const counts = countAttendance(attendance.map((item) => item.status));
  const gradesBySubject = groupBy(grades, (grade) => grade.subjectId);
  const remarks = behavior.filter((item) => item.kind === "remark").length;
  const praise = behavior.length - remarks;

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {entry.student.lastName} {entry.student.firstName}
      </h2>
      <p className="text-lg">
        {strings.className_} {schoolClass.name}, {t.registerNumber}: {entry.enrollment.registerNumber}
      </p>

      <Button asChild variant="outline">
        <Link to={`/klasy/${classId}/wiadomosc?uczen=${enrollmentId}&typ=grades`}>{o.messageLink}</Link>
      </Button>

      <section className="space-y-2" aria-labelledby="student-attendance">
        <h3 id="student-attendance" className="text-xl font-bold">
          {t.attendanceCounts}
        </h3>
        <ul className="text-lg" data-testid="attendance-counts">
          {(Object.keys(counts) as (keyof typeof counts)[]).map((status) => (
            <li key={status}>
              {ATTENDANCE_LABELS[status]}: {counts[status]}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="student-grades">
        <h3 id="student-grades" className="text-xl font-bold">
          {t.gradesTitle}
        </h3>
        {grades.length === 0 && <p>{t.noGrades}</p>}
        {[...gradesBySubject.entries()].map(([subjectId, items]) => (
          <div key={subjectId}>
            <h4 className="text-lg font-bold">{subjects.find((item) => item.id === subjectId)?.name ?? "?"}</h4>
            <GradeList grades={items} subjects={subjects} onChanged={details.reload} />
          </div>
        ))}
        {activeSubjects.length > 0 && (
          <GradeForm
            key={`grade-${formKey}`}
            subjects={subjects}
            enrollmentId={enrollmentId}
            roster={undefined}
            onDone={() => {
              setFormKey((value) => value + 1);
              details.reload();
            }}
          />
        )}
      </section>

      <section className="space-y-3" aria-labelledby="student-behavior">
        <h3 id="student-behavior" className="text-xl font-bold">
          {t.behaviorTitle}
        </h3>
        <p className="text-lg" data-testid="behavior-counts">
          {t.remarkCount}: {remarks}, {t.praiseCount}: {praise}
        </p>
        {behavior.length === 0 && <p>{t.noBehavior}</p>}
        <ul className="space-y-2">
          {behavior.map((item) =>
            editingBehavior === item.id ? (
              <li key={item.id}>
                <BehaviorForm
                  enrollmentId={enrollmentId}
                  editing={item}
                  onDone={() => {
                    setEditingBehavior(null);
                    details.reload();
                  }}
                  onCancel={() => setEditingBehavior(null)}
                />
              </li>
            ) : (
              <li key={item.id} className="flex flex-wrap items-center gap-3 text-lg">
                <span>
                  <strong>{item.kind === "remark" ? t.remark : t.praise}</strong> ({formatDatePl(item.date)}):{" "}
                  {item.text}
                </span>
                <Button
                  variant="outline"
                  aria-label={`${t.edit}: ${item.text}`}
                  onClick={() => setEditingBehavior(item.id)}
                >
                  {t.edit}
                </Button>
                <DeleteButton
                  label={t.delete}
                  confirmLabel={t.confirmDelete}
                  cancelLabel={strings.cancel}
                  onConfirm={async () => {
                    await deleteBehavior(db, item.id);
                    details.reload();
                  }}
                />
              </li>
            ),
          )}
        </ul>
        <BehaviorForm
          key={`behavior-${formKey}`}
          enrollmentId={enrollmentId}
          onDone={() => {
            setFormKey((value) => value + 1);
            details.reload();
          }}
        />
      </section>
    </main>
  );
}
