import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { SelectField, TextField } from "@/components/ui/fields";
import { addDays, formatDatePl, isValidDateString, toDateString, weekdayOf } from "@/features/diary/dates";
import { countAttendance, formatGrade, groupBy } from "@/features/diary/rules";
import {
  createLesson,
  listAttendanceForLessons,
  listClassBehaviorForDate,
  listClassGradesForDate,
  listLessons,
  listSlots,
} from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { listRoster } from "@/infrastructure/database/schoolRepository";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";
import type { Subject } from "@/features/school/types";

function FreeLessonForm({
  classId,
  date,
  subjects,
  onDone,
}: {
  classId: string;
  date: string;
  subjects: Subject[];
  onDone: () => void;
}) {
  const { db } = useApp();
  const [subjectId, setSubjectId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(subjectId !== "" || startTime !== "" || endTime !== "" || topic !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!subjectId) return setError(t.chooseSubject);
    try {
      await createLesson(db, classId, date, { subjectId, startTime, endTime, topic });
      setSubjectId("");
      setStartTime("");
      setEndTime("");
      setTopic("");
      setError(null);
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit} aria-labelledby="free-lesson">
      <h4 id="free-lesson" className="text-lg font-bold">
        {t.freeLessonTitle}
      </h4>
      <SelectField id="free-subject" label={t.subject} value={subjectId} onChange={setSubjectId}>
        <option value="">{t.chooseSubject}</option>
        {subjects.map((subject) => (
          <option key={subject.id} value={subject.id}>
            {subject.name}
          </option>
        ))}
      </SelectField>
      <TextField id="free-start" label={t.startTime} value={startTime} onChange={setStartTime} />
      <TextField id="free-end" label={t.endTime} value={endTime} onChange={setEndTime} />
      <TextField id="free-topic" label={t.topic} value={topic} onChange={setTopic} />
      {error && <p role="alert">{error}</p>}
      <Button type="submit">{t.addLesson}</Button>
    </form>
  );
}

export function DayPage() {
  const { classId = "", date: dateParam } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();
  const date = dateParam && isValidDateString(dateParam) ? dateParam : toDateString(new Date());
  const classData = useClassData(classId);
  const day = useLoad(async () => {
    const lessons = await listLessons(db, classId, date);
    const [slots, attendance, grades, behavior, archived] = await Promise.all([
      listSlots(db, classId),
      listAttendanceForLessons(
        db,
        lessons.map((lesson) => lesson.id),
      ),
      listClassGradesForDate(db, classId, date),
      listClassBehaviorForDate(db, classId, date),
      listRoster(db, classId, true),
    ]);
    return { lessons, slots, attendance, grades, behavior, archived };
  }, [db, classId, date]);
  const [error, setError] = useState<string | null>(null);

  if (!classData.data || !day.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects, activeSubjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const { lessons, slots, attendance, grades, behavior, archived } = day.data;
  const entries = [...roster, ...archived];

  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";
  const studentName = (enrollmentId: string) => {
    const entry = entries.find((item) => item.enrollment.id === enrollmentId);
    return entry ? `${entry.student.lastName} ${entry.student.firstName}` : "?";
  };
  const go = (next: string) => navigate(`/klasy/${classId}/dzien/${next}`);
  const activeIds = new Set(activeSubjects.map((subject) => subject.id));
  const daySlots = slots.filter((slot) => slot.weekday === weekdayOf(date) && activeIds.has(slot.subjectId));
  const gradesBySubject = groupBy(grades, (grade) => grade.subjectId);

  const startFromSlot = async (slotId: string) => {
    const slot = slots.find((item) => item.id === slotId);
    if (!slot) return;
    try {
      const lesson = await createLesson(
        db,
        classId,
        date,
        { subjectId: slot.subjectId, startTime: slot.startTime, endTime: slot.endTime, topic: "" },
        slot.id,
      );
      navigate(`/klasy/${classId}/lekcje/${lesson.id}`);
    } catch (caught) {
      setError(describeError(caught));
    }
  };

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
              const unmarked = roster.filter((entry) => !markedIds.has(entry.enrollment.id)).length;
              return (
                <li key={lesson.id} className="space-y-1 rounded-2xl border-2 border-black p-3 text-lg">
                  <p className="font-bold">
                    {lesson.startTime}–{lesson.endTime} {subjectName(lesson.subjectId)}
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
        {error && <p role="alert">{error}</p>}
        <h4 className="text-lg font-bold">{t.startFromPlan}</h4>
        {daySlots.length === 0 ? (
          <p>{t.noSlotsForDay}</p>
        ) : (
          <ul className="space-y-2">
            {daySlots.map((slot) => (
              <li key={slot.id}>
                <Button variant="outline" onClick={() => startFromSlot(slot.id)}>
                  {t.startLesson}: {slot.startTime} {subjectName(slot.subjectId)}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {activeSubjects.length > 0 && (
          <FreeLessonForm classId={classId} date={date} subjects={activeSubjects} onDone={day.reload} />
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
