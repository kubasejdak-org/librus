import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { BackLink, Tile, TileGrid } from "@/components/ui/nav";
import { getClass, listRoster } from "@/infrastructure/database/schoolRepository";
import { deleteClass } from "@/infrastructure/database/classRemovalRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { organizationStrings as o } from "@/shared/organizationStrings";
import { yearStrings as y } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { RemoveDialog } from "./RemoveDialog";
import { RosterList } from "./RosterList";
import { useLoad } from "./useLoad";

export function ClassPage() {
  const { classId = "" } = useParams();
  return <ClassOverview key={classId} classId={classId} />;
}

function ClassOverview({ classId }: { classId: string }) {
  const { db } = useApp();
  const navigate = useNavigate();
  const [removing, setRemoving] = useState(false);
  const { data, failed } = useLoad(async () => {
    const [schoolClass, roster] = await Promise.all([getClass(db, classId), listRoster(db, classId)]);
    return { schoolClass, roster };
  }, [db, classId]);

  if (failed) return <p role="alert">{strings.genericError}</p>;
  if (!data) return <p>{strings.loading}</p>;
  const { schoolClass, roster } = data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;

  const base = `/klasy/${classId}`;
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BackLink to="/" compact>
          {strings.back}
        </BackLink>
        <Button
          type="button"
          variant="outline"
          size="compact"
          className="border-neutral-300"
          onClick={() => setRemoving(true)}
        >
          <Icon name="trash" className="size-4" />
          {strings.removeClass}
        </Button>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
        {strings.className_} {schoolClass.name}
      </h1>
      <nav aria-label={strings.className_}>
        <TileGrid compact>
          <Tile to={`${base}/lekcje`} icon="today" compact emphasized>
            {t.lessonsTitle}
          </Tile>
          <Tile to={`${base}/uczniowie`} icon="student" compact emphasized>
            {strings.rosterTitle}
          </Tile>
          <Tile to={`${base}/przedmioty`} icon="subjects" compact>
            {strings.classSubjects}
          </Tile>
          <Tile to={`${base}/dzien`} icon="calendar" compact>
            {t.dayLink}
          </Tile>
          <Tile to={`${base}/oceny`} icon="grades" compact>
            {t.gradebookLink}
          </Tile>
          <Tile to={`${base}/plan`} icon="timetable" compact>
            {t.timetableLink}
          </Tile>
          <Tile to={`${base}/prace-domowe`} icon="homework" compact>
            {o.homeworkLink}
          </Tile>
          <Tile to={`${base}/sprawdziany`} icon="tests" compact>
            {o.assessmentsLink}
          </Tile>
          <Tile to={`${base}/wiadomosc`} icon="message" compact>
            {o.messageLink}
          </Tile>
          <Tile to={`${base}/koniec-roku`} icon="year" compact>
            {y.yearLink}
          </Tile>
        </TileGrid>
      </nav>
      <section className="space-y-2" aria-labelledby="roster-title">
        <h2 id="roster-title" className="text-lg font-semibold">
          {strings.rosterTitle}
        </h2>
        <RosterList roster={roster} />
      </section>
      {removing && (
        <RemoveDialog
          title={`${strings.removeClass} ${schoolClass.name}?`}
          note={strings.removeClassNote}
          onConfirm={async () => {
            await deleteClass(db, classId);
            void navigate("/", { replace: true });
          }}
          onClose={() => setRemoving(false)}
        />
      )}
    </main>
  );
}
