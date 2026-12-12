import { BackLink } from "@/components/ui/nav";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { TextField } from "@/components/ui/fields";
import { addDays, formatDatePl, isValidDateString, toDateString } from "@/features/diary/dates";
import { countAttendance, formatGrade, groupBy } from "@/features/diary/rules";
import {
  listAttendanceForLessons,
  listClassBehaviorForDate,
  listClassGradesForDate,
  listLessons,
} from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { listRoster } from "@/infrastructure/database/schoolRepository";
import { useApp } from "./context";
import { useClassData } from "./useClassData";
import { useLoad } from "./useLoad";

export function DayPage() {
  const { classId = "", date: dateParam } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();
  const date = dateParam && isValidDateString(dateParam) ? dateParam : toDateString(new Date());
  const classData = useClassData(classId);
  const day = useLoad(async () => {
    const lessons = await listLessons(db, classId, date);
    const [attendance, grades, behavior, archived] = await Promise.all([
      listAttendanceForLessons(
        db,
        lessons.map((lesson) => lesson.id),
      ),
      listClassGradesForDate(db, classId, date),
      listClassBehaviorForDate(db, classId, date),
      listRoster(db, classId, true),
    ]);
    return { lessons, attendance, grades, behavior, archived };
  }, [db, classId, date]);

  if (!classData.data || !day.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const { lessons, attendance, grades, behavior, archived } = day.data;
  const entries = [...roster, ...archived];

  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";
  const studentName = (enrollmentId: string) => {
    const entry = entries.find((item) => item.enrollment.id === enrollmentId);
    return entry ? `${entry.student.lastName} ${entry.student.firstName}` : "?";
  };
  const go = (next: string) => navigate(`/klasy/${classId}/dzien/${next}`);
  const gradesBySubject = groupBy(grades, (grade) => grade.subjectId);

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}`}>{t.backToClass}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.dayLink} – {schoolClass.name}
      </h2>
      <div className="space-y-3">
        <p className="text-xl" data-testid="day-label">
          {formatDatePl(date)}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="outline"
            className="min-h-16 flex-col gap-0 px-1 py-1 text-base"
            aria-label={t.previousDay}
            onClick={() => go(addDays(date, -1))}
          >
            <Icon name="prev" className="size-6" />
            Poprzedni
          </Button>
          <Button
            variant="outline"
            className="min-h-16 flex-col gap-0 px-1 py-1 text-base"
            aria-label={t.goToToday}
            onClick={() => go(toDateString(new Date()))}
          >
            <Icon name="today" className="size-6" />
            Dziś
          </Button>
          <Button
            variant="outline"
            className="min-h-16 flex-col gap-0 px-1 py-1 text-base"
            aria-label={t.nextDay}
            onClick={() => go(addDays(date, 1))}
          >
            <Icon name="next" className="size-6" />
            Następny
          </Button>
        </div>
        <TextField
          id="day-date"
          label={t.date}
          type="date"
          value={date}
          onChange={(value) => isValidDateString(value) && go(value)}
        />
      </div>

      <section className="space-y-3" aria-labelledby="lessons-title">
        <h3 id="lessons-title" className="text-xl font-bold">
          {t.lessonsTitle}
        </h3>
        {lessons.length === 0 ? (
          <p>{t.noLessons}</p>
        ) : (
          <ul className="space-y-2" data-testid="lesson-list">
            {lessons.map((lesson) => {
              const marks = attendance.filter((item) => item.lessonId === lesson.id);
              const counts = countAttendance(marks.map((item) => item.status));
              const markedIds = new Set(marks.map((item) => item.enrollmentId));
              const enrollmentIds = lesson.attendanceRoster ?? roster.map((entry) => entry.enrollment.id);
              const unmarked = enrollmentIds.filter((id) => !markedIds.has(id)).length;
              return (
                <li key={lesson.id} className="space-y-1 rounded-2xl border-2 border-black p-3 text-lg">
                  <p className="font-bold">
                    {lesson.startTime}
                    {lesson.endTime && `–${lesson.endTime}`} {subjectName(lesson.subjectId)}
                  </p>
                  {lesson.topic && <p>{lesson.topic}</p>}
                  <p>
                    {t.attendanceStatus.present}: {counts.present}, {t.attendanceStatus.absent}: {counts.absent},{" "}
                    {t.attendanceStatus.late}: {counts.late}, {t.attendanceStatus.excused}: {counts.excused},{" "}
                    {t.unmarked}: {unmarked}
                  </p>
                  <Link
                    className="inline-flex min-h-12 items-center underline"
                    to={`/klasy/${classId}/lekcje/${lesson.id}`}
                  >
                    {t.openLesson}: {lesson.startTime} {subjectName(lesson.subjectId)}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="daily-grades">
        <h3 id="daily-grades" className="text-xl font-bold">
          {t.dailyGrades}
        </h3>
        {grades.length === 0 && <p>{t.noDailyGrades}</p>}
        {[...gradesBySubject.entries()].map(([subjectId, items]) => (
          <div key={subjectId}>
            <h4 className="text-2xl font-bold">{subjectName(subjectId)}</h4>
            <ul className="text-lg">
              {items.map((grade) => (
                <li key={grade.id}>
                  {studentName(grade.enrollmentId)}: {formatGrade(grade)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="space-y-3" aria-labelledby="daily-behavior">
        <h3 id="daily-behavior" className="text-xl font-bold">
          {t.behaviorDayTitle}
        </h3>
        {behavior.length === 0 && <p>{t.noBehavior}</p>}
        <ul className="text-lg">
          {behavior.map((entry) => (
            <li key={entry.id}>
              {entry.kind === "remark" ? t.remark : t.praise} – {studentName(entry.enrollmentId)}: {entry.text}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
