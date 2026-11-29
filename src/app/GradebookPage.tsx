import { useState } from "react";
import { Link, useParams } from "react-router";
import { SelectField } from "@/components/ui/fields";
import { formatGrade } from "@/features/diary/rules";
import { listClassGrades } from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { GradeForm } from "./GradeForm";
import { GradeList } from "./GradeList";
import { useApp } from "./context";
import { useClassData } from "./useClassData";
import { useLoad } from "./useLoad";

export function GradebookPage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const classData = useClassData(classId);
  const grades = useLoad(() => listClassGrades(db, classId), [db, classId]);
  const [subjectChoice, setSubjectChoice] = useState("");
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !grades.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const subjectId = subjectChoice || subjects[0]?.id || "";
  const subjectGrades = grades.data.filter((grade) => grade.subjectId === subjectId);

  return (
    <main className="space-y-6">
      <Link className="inline-flex min-h-12 items-center text-lg underline" to={`/klasy/${classId}`}>
        {t.backToClass}
      </Link>
      <h2 className="text-2xl font-bold">
        {t.gradebookTitle} – {schoolClass.name}
      </h2>
      {subjects.length === 0 ? (
        <p>{t.needSubjects}</p>
      ) : (
        <>
          <SelectField id="gradebook-subject" label={t.subject} value={subjectId} onChange={setSubjectChoice}>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </SelectField>
          <table className="w-full text-left text-lg" data-testid="gradebook">
            <thead>
              <tr>
                <th scope="col">{strings.registerNumber}</th>
                <th scope="col">{t.student}</th>
                <th scope="col">{t.gradesTitle}</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((entry) => (
                <tr key={entry.enrollment.id}>
                  <td>{entry.enrollment.registerNumber}</td>
                  <td>
                    {entry.student.lastName} {entry.student.firstName}
                  </td>
                  <td>
                    {subjectGrades
                      .filter((grade) => grade.enrollmentId === entry.enrollment.id)
                      .map(formatGrade)
                      .join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <GradeForm
            key={`${formKey}-${subjectId}`}
            subjects={subjects}
            roster={roster}
            subjectId={subjectId}
            onDone={() => {
              setFormKey((value) => value + 1);
              grades.reload();
            }}
          />
          {subjectGrades.length > 0 && (
            <section aria-label={t.gradesTitle}>
              <GradeList
                grades={subjectGrades}
                subjects={subjects}
                onChanged={grades.reload}
                studentName={(id) => {
                  const entry = roster.find((item) => item.enrollment.id === id);
                  return entry ? `${entry.student.lastName} ${entry.student.firstName}` : "?";
                }}
              />
            </section>
          )}
        </>
      )}
    </main>
  );
}
