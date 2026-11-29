import { createHashRouter, Link, Outlet, RouterProvider } from "react-router";
import { strings } from "@/shared/strings";
import { DiagnosticsPage } from "./DiagnosticsPage";
import { HomePage } from "./HomePage";

function Layout() {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">{strings.appName}</h1>
        <p className="text-lg">{strings.appSubtitle}</p>
        <nav className="mt-3 flex gap-3">
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
            {strings.navHome}
          </Link>
          <Link className="inline-flex min-h-12 items-center text-lg underline" to="/diagnostyka">
            {strings.navDiagnostics}
          </Link>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/diagnostyka", element: <DiagnosticsPage /> },
      { path: "*", element: <p>{strings.notFound}</p> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
