import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { BackLink, Tile, TileGrid } from "@/components/ui/nav";
import { ListEmpty, RecordList } from "@/components/ui/record-list";
import { formatLessonStart } from "@/features/diary/dates";
import { listSubjectLessons, listSubjectsWithLessons, startLesson } from "@/infrastructure/database/diaryRepository";
import { getClass } from "@/infrastructure/database/schoolRepository";
import { listSubjects } from "@/infrastructure/database/subjectRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

export function LessonSubjectsPage() {
  const { classId = "" } = useParams();
  const { db } = useApp();
  const { data, failed } = useLoad(async () => {
    const [schoolClass, subjects, withLessons] = await Promise.all([
      getClass(db, classId),
      listSubjects(db, classId, true),
      listSubjectsWithLessons(db, classId),
    ]);
    return { schoolClass, subjects: subjects.filter((subject) => !subject.archivedAt || withLessons.has(subject.id)) };
  }, [db, classId]);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;
  if (!data.schoolClass) return <p>{strings.classNotFound}</p>;

  return (
    <main className="space-y-4">
      <BackLink to={`/klasy/${classId}`} compact>
        {t.backToClass}
      </BackLink>
      <header className="space-y-1">
        <p className="text-sm text-neutral-600">
          {strings.className_} {data.schoolClass.name}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{t.lessonsTitle}</h1>
      </header>
      {data.subjects.length === 0 ? (
        <ListEmpty>{t.needSubjects}</ListEmpty>
      ) : (
        <TileGrid compact>
          {data.subjects.map((subject) => (
            <Tile key={subject.id} to={`/klasy/${classId}/przedmioty/${subject.id}/lekcje`} icon="subjects" compact>
              {subject.name}
            </Tile>
          ))}
        </TileGrid>
      )}
    </main>
  );
}

export function SubjectLessonsPage() {
  const { classId = "", subjectId = "" } = useParams();
  return <SubjectLessons key={`${classId}/${subjectId}`} classId={classId} subjectId={subjectId} />;
}

function SubjectLessons({ classId, subjectId }: { classId: string; subjectId: string }) {
  const { db } = useApp();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data, failed } = useLoad(async () => {
    const [schoolClass, subjects, lessons] = await Promise.all([
      getClass(db, classId),
      listSubjects(db, classId, true),
      listSubjectLessons(db, classId, subjectId),
    ]);
    return { schoolClass, subject: subjects.find((subject) => subject.id === subjectId), lessons };
  }, [db, classId, subjectId]);
  useUnsavedForm(starting);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;
  const { schoolClass, subject, lessons } = data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  if (!subject) return <p>{t.subjectNotFound}</p>;

  const start = async () => {
    if (starting) return;
    setStarting(true);
    setError(null);
    try {
      const lesson = await startLesson(db, classId, subjectId);
      void navigate(`/klasy/${classId}/lekcje/${lesson.id}`);
    } catch (caught) {
      setError(describeError(caught));
      setStarting(false);
    }
  };

  return (
    <main className="space-y-4">
      <BackLink to={`/klasy/${classId}/lekcje`} compact>
        {t.backToLessons}
      </BackLink>
      <header className="space-y-1">
        <p className="text-sm text-neutral-600">
          {strings.className_} {schoolClass.name}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{subject.name}</h1>
      </header>
      {!subject.archivedAt && (
        <Button type="button" size="compact" disabled={starting} onClick={() => void start()}>
          <Icon name="plus" className="size-4" />
          {t.startLesson}
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
      <section className="space-y-2" aria-labelledby="lesson-history">
        <h2 id="lesson-history" className="text-lg font-semibold">
          {t.lessonHistory}
        </h2>
        {lessons.length === 0 ? (
          <ListEmpty>{t.emptyLessonHistory}</ListEmpty>
        ) : (
          <RecordList testId="subject-lesson-history">
            {lessons.map((lesson) => (
              <li key={lesson.id} className="px-2">
                <Link
                  to={`/klasy/${classId}/lekcje/${lesson.id}`}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
                >
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block font-semibold">{formatLessonStart(lesson)}</span>
                    {lesson.topic && <span className="block text-neutral-600">{lesson.topic}</span>}
                  </span>
                  <Icon name="next" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </RecordList>
        )}
      </section>
    </main>
  );
}
