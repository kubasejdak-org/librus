import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { DeleteButton, SelectField, TextField } from "@/components/ui/fields";
import { formatDatePl } from "@/features/diary/dates";
import type { AttendanceStatus, Lesson } from "@/features/diary/types";
import { ATTENDANCE_STATUSES } from "@/features/diary/types";
import type { RosterEntry, Subject } from "@/features/school/types";
import {
  clearAttendance,
  deleteLesson,
  getLesson,
  listLessonAttendance,
  markAbsentForDay,
  setAttendance,
  updateLesson,
} from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { GradeForm } from "./GradeForm";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { describeError, useLoad } from "./useLoad";

function LessonDetails({ lesson, subjects, onSaved }: { lesson: Lesson; subjects: Subject[]; onSaved: () => void }) {
  const { db } = useApp();
  const [subjectId, setSubjectId] = useState(lesson.subjectId);
  const [startTime, setStartTime] = useState(lesson.startTime);
  const [endTime, setEndTime] = useState(lesson.endTime);
  const [topic, setTopic] = useState(lesson.topic);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty =
    subjectId !== lesson.subjectId ||
    startTime !== lesson.startTime ||
    endTime !== lesson.endTime ||
    topic !== lesson.topic;
  useUnsavedForm(dirty);

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      await updateLesson(db, lesson.id, { subjectId, startTime, endTime, topic });
      setError(null);
      setSaved(true);
      onSaved();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <SelectField id="lesson-subject" label={t.subject} value={subjectId} onChange={setSubjectId}>
        {subjects
          .filter((subject) => !subject.archivedAt || subject.id === lesson.subjectId)
          .map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
      </SelectField>
      <TextField id="lesson-start" label={t.startTime} value={startTime} onChange={setStartTime} />
      <TextField id="lesson-end" label={t.endTime} value={endTime} onChange={setEndTime} />
      <TextField id="lesson-topic" label={t.topic} value={topic} onChange={setTopic} />
      {error && <p role="alert">{error}</p>}
      {saved && !dirty && <p role="status">{strings.saved}</p>}
      <Button type="submit" disabled={!dirty}>
        {t.saveLesson}
      </Button>
    </form>
  );
}

function AttendanceRow({
  entry,
  status,
  onChange,
  onClear,
  onWholeDay,
}: {
  entry: RosterEntry;
  status: AttendanceStatus | undefined;
  onChange: (status: AttendanceStatus) => void;
  onClear: () => void;
  onWholeDay: () => void;
}) {
  const name = `${entry.student.lastName} ${entry.student.firstName}`;
  return (
    <li className="space-y-2 rounded-2xl border-2 border-black p-3" aria-label={name}>
      <p className="text-lg font-bold">
        {entry.enrollment.registerNumber}. {name}:{" "}
        <span data-testid={`status-${entry.enrollment.registerNumber}`}>
          {status ? t.attendanceStatus[status] : t.attendanceNotMarked}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        {ATTENDANCE_STATUSES.map((item) => (
          <Button
            key={item}
            type="button"
            variant={status === item ? "default" : "outline"}
            aria-pressed={status === item}
            aria-label={`${t.attendanceStatus[item]}: ${name}`}
            onClick={() => onChange(item)}
          >
            <Icon name={item} className="size-6" />
            {t.attendanceStatus[item]}
          </Button>
        ))}
        <Button type="button" variant="outline" aria-label={`${t.clearAttendance}: ${name}`} onClick={onClear}>
          {t.clearAttendance}
        </Button>
        <Button type="button" variant="outline" aria-label={`${t.absentWholeDay}: ${name}`} onClick={onWholeDay}>
          {t.absentWholeDay}
        </Button>
      </div>
    </li>
  );
}

export function LessonPage() {
  const { classId = "", lessonId = "" } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();
  const classData = useClassData(classId);
  const lessonData = useLoad(async () => {
    const lesson = await getLesson(db, lessonId);
    const attendance = lesson ? await listLessonAttendance(db, lessonId) : [];
    return { lesson: lesson ?? null, attendance };
  }, [db, lessonId]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gradeKey, setGradeKey] = useState(0);

  if (!classData.data || !lessonData.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const { lesson, attendance } = lessonData.data;
  if (!lesson || lesson.classId !== classId) return <p>{t.lessonNotFound}</p>;

  const run = async (action: () => Promise<unknown>, success: string | null = null) => {
    try {
      await action();
      setError(null);
      setMessage(success);
      lessonData.reload();
    } catch (caught) {
      setError(describeError(caught));
    }
  };
  const subject = subjects.find((item) => item.id === lesson.subjectId);

  return (
    <main className="space-y-6">
      <BackLink to={`/klasy/${classId}/dzien/${lesson.date}`}>{t.backToDay}</BackLink>
      <h2 className="text-3xl font-bold">
        {t.lessonTitle}: {subject?.name}
      </h2>
      <p className="text-lg">{formatDatePl(lesson.date)}</p>
      <LessonDetails lesson={lesson} subjects={subjects} onSaved={lessonData.reload} />

      <section className="space-y-3" aria-labelledby="attendance-title">
        <h3 id="attendance-title" className="text-xl font-bold">
          {t.attendanceTitle}
        </h3>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <ul className="space-y-3">
          {roster.map((entry) => (
            <AttendanceRow
              key={entry.enrollment.id}
              entry={entry}
              status={attendance.find((item) => item.enrollmentId === entry.enrollment.id)?.status}
              onChange={(status) => run(() => setAttendance(db, lesson.id, entry.enrollment.id, status))}
              onClear={() => run(() => clearAttendance(db, lesson.id, entry.enrollment.id))}
              onWholeDay={() =>
                run(() => markAbsentForDay(db, classId, lesson.date, entry.enrollment.id), t.absentWholeDayDone)
              }
            />
          ))}
        </ul>
      </section>

      {subject && !subject.archivedAt && (
        <section className="space-y-3" aria-labelledby="lesson-grades">
          <h3 id="lesson-grades" className="text-xl font-bold">
            {t.addGrade}
          </h3>
          <GradeForm
            key={gradeKey}
            subjects={subjects}
            roster={roster}
            subjectId={lesson.subjectId}
            lessonId={lesson.id}
            date={lesson.date}
            onDone={() => setGradeKey((value) => value + 1)}
          />
        </section>
      )}

      <DeleteButton
        label={t.deleteLesson}
        confirmLabel={t.confirmDelete}
        cancelLabel={strings.cancel}
        onConfirm={async () => {
          await deleteLesson(db, lesson.id);
          navigate(`/klasy/${classId}/dzien/${lesson.date}`);
        }}
      />
    </main>
  );
}
