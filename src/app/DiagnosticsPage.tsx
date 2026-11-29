import { Link } from "react-router";
import { strings } from "@/shared/strings";
import { StatusPanel } from "./StatusPanel";

export function DiagnosticsPage() {
  return (
    <main className="space-y-6">
      <h2 className="text-2xl font-bold">{strings.diagnosticsTitle}</h2>
      <StatusPanel />
      <Link className="inline-flex min-h-12 items-center text-lg underline" to="/">
        {strings.backToHome}
      </Link>
    </main>
  );
}
