import { useEffect } from "react";
import { createHashRouter, Link, Outlet, RouterProvider, useLocation } from "react-router";
import { organizationStrings } from "@/shared/organizationStrings";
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
import { TimetablePage } from "./TimetablePage";
import { HomePage } from "./HomePage";
import { SettingsPage } from "./SettingsPage";

function Layout() {
  const { pathname } = useLocation();
  const { lockParent } = useApp();
  // Parent access lasts only while the user stays in the settings area.
  useEffect(() => {
    if (!pathname.startsWith("/ustawienia")) lockParent();
  }, [pathname, lockParent]);
  return (
    <div className="mx-auto max-w-3xl p-4">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">{strings.appName}</h1>
        <p className="text-lg">{strings.appSubtitle}</p>
        <nav className="mt-3 flex gap-4">
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
            {strings.navHome}
          </Link>
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/kalendarz">
            {organizationStrings.calendarLink}
          </Link>
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/ustawienia">
            {strings.navSettings}
          </Link>
        </nav>
      </header>
      <Outlet />
      <footer className="mt-8 text-sm" aria-label={strings.buildId}>
        {strings.buildId}: <span data-testid="build-id">{__BUILD_ID__}</span>
      </footer>
    </div>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/klasy/:classId", element: <ClassPage /> },
      { path: "/klasy/:classId/plan", element: <TimetablePage /> },
      { path: "/klasy/:classId/dzien/:date?", element: <DayPage /> },
      { path: "/klasy/:classId/lekcje/:lessonId", element: <LessonPage /> },
      { path: "/klasy/:classId/oceny", element: <GradebookPage /> },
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
