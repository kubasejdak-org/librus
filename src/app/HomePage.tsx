import { strings } from "@/shared/strings";
import { StatusPanel } from "./StatusPanel";
import { ProbeCard } from "./ProbeCard";
import { UnsavedNoteCard } from "./UnsavedNoteCard";

export function HomePage() {
  return (
    <main className="space-y-6">
      <h2 className="text-2xl font-bold">{strings.stage0Title}</h2>
      <p className="text-lg">{strings.stage0Intro}</p>
      <StatusPanel />
      <ProbeCard />
      <UnsavedNoteCard />
    </main>
  );
}
