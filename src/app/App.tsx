import { createHashRouter, Link, Outlet, RouterProvider } from "react-router";
import { strings } from "@/shared/strings";
import { AppProvider } from "./AppProvider";
import { ClassPage } from "./ClassPage";
import { DayPage } from "./DayPage";
import { GradebookPage } from "./GradebookPage";
import { LessonPage } from "./LessonPage";
import { StudentPage } from "./StudentPage";
import { TimetablePage } from "./TimetablePage";
import { HomePage } from "./HomePage";
import { SettingsPage } from "./SettingsPage";

function Layout() {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">{strings.appName}</h1>
        <p className="text-lg">{strings.appSubtitle}</p>
        <nav className="mt-3 flex gap-4">
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
            {strings.navHome}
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
