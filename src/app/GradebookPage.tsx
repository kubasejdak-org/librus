import { BackLink } from "@/components/ui/nav";
import { useState } from "react";
import { useParams } from "react-router";
import { SelectField } from "@/components/ui/fields";
import { formatGrade } from "@/features/diary/rules";
import { listClassGrades } from "@/infrastructure/database/diaryRepository";
import { listRoster } from "@/infrastructure/database/schoolRepository";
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
  const grades = useLoad(async () => {
    const [items, archived] = await Promise.all([listClassGrades(db, classId), listRoster(db, classId, true)]);
    return { items, archived };
  }, [db, classId]);
  const [subjectChoice, setSubjectChoice] = useState("");
  const [formKey, setFormKey] = useState(0);

  if (!classData.data || !grades.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects, activeSubjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const subjectId = subjectChoice || activeSubjects[0]?.id || subjects[0]?.id || "";
  const subjectGrades = grades.data.items.filter((grade) => grade.subjectId === subjectId);
  const entries = [...roster, ...grades.data.archived];

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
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
          {activeSubjects.some((item) => item.id === subjectId) && (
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
          )}
          {subjectGrades.length > 0 && (
            <section aria-label={t.gradesTitle}>
              <GradeList
                grades={subjectGrades}
                subjects={subjects}
                onChanged={grades.reload}
                studentName={(id) => {
                  const entry = entries.find((item) => item.enrollment.id === id);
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
