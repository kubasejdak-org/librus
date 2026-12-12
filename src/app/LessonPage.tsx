import { BackLink } from "@/components/ui/nav";
import { useState, type SyntheticEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { ListEmpty, RecordList } from "@/components/ui/record-list";
import { Icon } from "@/components/ui/icons";
import { DeleteButton, SelectField, TextField } from "@/components/ui/fields";
import { formatLessonStart } from "@/features/diary/dates";
import type { AttendanceStatus, Lesson } from "@/features/diary/types";
import { ATTENDANCE_LABELS, nextAttendanceMark } from "@/features/diary/rules";
import type { RosterEntry, Subject } from "@/features/school/types";
import {
  cycleLessonAttendance,
  deleteLesson,
  getLesson,
  listLessonAttendance,
  updateLesson,
} from "@/infrastructure/database/diaryRepository";
import { listRoster } from "@/infrastructure/database/schoolRepository";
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
      {!lesson.startedAt && (
        <>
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
        </>
      )}
      <TextField id="lesson-topic" label={t.topic} value={topic} onChange={setTopic} />
      {error && <p role="alert">{error}</p>}
      {saved && !dirty && <p role="status">{strings.saved}</p>}
      <Button type="submit" disabled={!dirty}>
        {t.saveLesson}
      </Button>
    </form>
  );
}

const markColors = {
  present: "border-green-700 bg-green-100 text-green-800",
  absent: "border-red-700 bg-red-100 text-red-800",
  late: "border-[#a16207] bg-[#fef9c3] text-[#854d0e]",
  excused: "border-sky-700 bg-sky-100 text-sky-800",
} as const;

function AttendanceRow({
  entry,
  status,
  onChange,
}: {
  entry: RosterEntry;
  status: AttendanceStatus | null;
  onChange: () => void;
}) {
  const name = `${entry.student.lastName} ${entry.student.firstName}`;
  const label = status ? ATTENDANCE_LABELS[status] : t.attendanceNotMarked;
  const next = nextAttendanceMark(status);
  return (
    <li className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm" aria-label={name}>
      <span className="min-w-0 wrap-anywhere">
        <span className="mr-2 text-neutral-600 tabular-nums">{entry.enrollment.registerNumber}.</span>
        {name}
      </span>
      <Button
        type="button"
        variant="outline"
        size="compact"
        className={`size-[48px] min-h-[48px] shrink-0 px-0 text-lg ${status ? markColors[status] : "border-neutral-400 bg-white"}`}
        aria-label={`${name}: ${label}. ${t.nextAttendance}: ${next ? ATTENDANCE_LABELS[next] : t.attendanceNotMarked}`}
        data-attendance={status ?? "unmarked"}
        onClick={onChange}
      >
        {status === "late" ? <span aria-hidden="true">S</span> : status && <Icon name={status} className="size-5" />}
      </Button>
      <span role="status" className="sr-only" data-testid={`status-${entry.enrollment.registerNumber}`}>
        {label}
      </span>
    </li>
  );
}

export function LessonPage() {
  const { classId = "", lessonId = "" } = useParams();
  return <LessonView key={`${classId}/${lessonId}`} classId={classId} lessonId={lessonId} />;
}

function LessonView({ classId, lessonId }: { classId: string; lessonId: string }) {
  const navigate = useNavigate();
  const { db } = useApp();
  const classData = useClassData(classId);
  const lessonData = useLoad(async () => {
    const lesson = await getLesson(db, lessonId);
    if (!lesson || lesson.classId !== classId) return { lesson: null, attendance: [], archived: [] };
    const [attendance, archived] = await Promise.all([
      listLessonAttendance(db, lessonId),
      listRoster(db, classId, true),
    ]);
    return { lesson, attendance, archived };
  }, [db, classId, lessonId]);
  const [pendingMarks, setPendingMarks] = useState(0);
  useUnsavedForm(pendingMarks > 0);
  const [error, setError] = useState<string | null>(null);
  const [gradeKey, setGradeKey] = useState(0);

  if (classData.failed || lessonData.failed) return <p role="alert">{strings.genericError}</p>;
  if (!classData.data || !lessonData.data) return <p>{strings.loading}</p>;
  const { schoolClass, roster, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const { lesson, attendance, archived } = lessonData.data;
  if (!lesson || lesson.classId !== classId) return <p>{t.lessonNotFound}</p>;

  const subject = subjects.find((item) => item.id === lesson.subjectId);
  const history = `/klasy/${classId}/przedmioty/${lesson.subjectId}/lekcje`;
  const marks = new Map(attendance.map((item) => [item.enrollmentId, item.status]));
  const attendanceRoster = lesson.attendanceRoster
    ? [...roster, ...archived].filter((entry) => lesson.attendanceRoster?.includes(entry.enrollment.id))
    : [...roster, ...archived.filter((entry) => marks.has(entry.enrollment.id))];
  attendanceRoster.sort((a, b) => a.enrollment.registerNumber - b.enrollment.registerNumber);

  const cycle = async (id: string) => {
    setPendingMarks((count) => count + 1);
    setError(null);
    try {
      await cycleLessonAttendance(db, lesson.id, id);
      lessonData.reload();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setPendingMarks((count) => count - 1);
    }
  };

  return (
    <main className="space-y-6">
      <BackLink to={history} compact>
        {t.backToLessonHistory}
      </BackLink>
      <h1 className="text-2xl font-semibold wrap-anywhere">
        {subject?.name ?? t.lessonTitle}
        <span className="mt-1 block text-base font-medium text-neutral-700">{formatLessonStart(lesson)}</span>
      </h1>

      <section className="space-y-3" aria-labelledby="attendance-title">
        <h2 id="attendance-title" className="text-lg font-semibold">
          {t.attendanceTitle}
        </h2>
        {error && <p role="alert">{error}</p>}
        {attendanceRoster.length === 0 ? (
          <ListEmpty>{strings.rosterEmpty}</ListEmpty>
        ) : (
          <RecordList testId="lesson-attendance">
            {attendanceRoster.map((entry) => (
              <AttendanceRow
                key={entry.enrollment.id}
                entry={entry}
                status={marks.get(entry.enrollment.id) ?? null}
                onChange={() => void cycle(entry.enrollment.id)}
              />
            ))}
          </RecordList>
        )}
      </section>

      <LessonDetails lesson={lesson} subjects={subjects} onSaved={lessonData.reload} />
      <BackLink to={`/klasy/${classId}/dzien/${lesson.date}`} compact>
        {t.backToDay}
      </BackLink>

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
          void navigate(history);
        }}
      />
    </main>
  );
}
