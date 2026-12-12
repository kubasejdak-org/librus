import { useEffect } from "react";
import { createHashRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { BottomNav } from "@/components/ui/nav";
import { strings } from "@/shared/strings";
import { AppProvider } from "./AppProvider";
import { useApp } from "./context";
import { AssessmentsPage } from "./AssessmentsPage";
import { CalendarPage } from "./CalendarPage";
import { ClassPage } from "./ClassPage";
import { ContactsPage } from "./ContactsPage";
import { HomeworkPage } from "./HomeworkPage";
import { MessagePage } from "./MessagePage";
import { NextYearPage } from "./NextYearPage";
import { YearPage } from "./YearPage";
import { DayPage } from "./DayPage";
import { GradebookPage } from "./GradebookPage";
import { LessonPage } from "./LessonPage";
import { StudentPage } from "./StudentPage";
import { RosterPage } from "./RosterPage";
import { TimetablePage } from "./TimetablePage";
import { HomePage } from "./HomePage";
import { SettingsPage } from "./SettingsPage";
import { ClassSubjectsPage, SubjectsPage } from "./SubjectsPage";
import { LessonSubjectsPage, SubjectLessonsPage } from "./SubjectLessonsPage";

function Layout() {
  const { pathname } = useLocation();
  const { lockParent } = useApp();
  // Parent access lasts only while the user stays in the settings area.
  useEffect(() => {
    if (!pathname.startsWith("/ustawienia")) lockParent();
  }, [pathname, lockParent]);
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 pb-32 pt-[max(1rem,env(safe-area-inset-top))]">
      <Outlet />
      <footer className="text-sm" aria-label={strings.buildId}>
        {strings.buildId}: <span data-testid="build-id">{__BUILD_ID__}</span>
      </footer>
      <BottomNav pathname={pathname} />
    </div>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/przedmioty", element: <SubjectsPage /> },
      { path: "/klasy/:classId", element: <ClassPage /> },
      { path: "/klasy/:classId/przedmioty", element: <ClassSubjectsPage /> },
      { path: "/klasy/:classId/przedmioty/:subjectId/lekcje", element: <SubjectLessonsPage /> },
      { path: "/klasy/:classId/plan", element: <TimetablePage /> },
      { path: "/klasy/:classId/dzien/:date?", element: <DayPage /> },
      { path: "/klasy/:classId/lekcje", element: <LessonSubjectsPage /> },
      { path: "/klasy/:classId/lekcje/:lessonId", element: <LessonPage /> },
      { path: "/klasy/:classId/oceny", element: <GradebookPage /> },
      { path: "/klasy/:classId/uczniowie", element: <RosterPage /> },
      { path: "/klasy/:classId/uczniowie/:enrollmentId", element: <StudentPage /> },
      { path: "/ustawienia", element: <SettingsPage /> },
      { path: "/ustawienia/kontakty", element: <ContactsPage /> },
      { path: "/kalendarz", element: <CalendarPage /> },
      { path: "/klasy/:classId/prace-domowe", element: <HomeworkPage /> },
      { path: "/klasy/:classId/sprawdziany", element: <AssessmentsPage /> },
      { path: "/klasy/:classId/wiadomosc", element: <MessagePage /> },
      { path: "/klasy/:classId/koniec-roku", element: <YearPage /> },
      { path: "/nowy-rok", element: <NextYearPage /> },
      { path: "*", element: <p>{strings.notFound}</p> },
    ],
  },
]);

export function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  );
}
