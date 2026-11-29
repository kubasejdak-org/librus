import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  clearProbes,
  createProbeDb,
  listProbes,
  saveProbe,
  type ProbeEntry,
} from "@/infrastructure/database/probe/probeDb";
import { strings } from "@/shared/strings";

const db = createProbeDb();

export function ProbeCard() {
  const [entries, setEntries] = useState<ProbeEntry[]>([]);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setEntries(await listProbes(db));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    listProbes(db).then(
      (loaded) => setEntries(loaded),
      () => setFailed(true),
    );
  }, []);

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      await saveProbe(db, text.trim(), __BUILD_ID__);
      setText("");
      await refresh();
    } catch {
      setFailed(true);
    }
  };

  const onClear = async () => {
    try {
      await clearProbes(db);
      await refresh();
    } catch {
      setFailed(true);
    }
  };

  return (
    <section className="space-y-3 rounded-md border-2 border-black p-4" aria-labelledby="probe-title">
      <h3 id="probe-title" className="text-xl font-bold">
        {strings.probeTitle}
      </h3>
      <p>{strings.probeHint}</p>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block text-lg font-semibold" htmlFor="probe-text">
          {strings.probeLabel}
        </label>
        <input
          id="probe-text"
          className="min-h-12 w-full rounded-md border-2 border-black px-3 text-lg"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex gap-3">
          <Button type="submit">{strings.probeSave}</Button>
          <Button type="button" variant="outline" onClick={onClear}>
            {strings.probeClear}
          </Button>
        </div>
      </form>
      {failed && <p role="alert">{strings.probeError}</p>}
      {entries.length === 0 ? (
        <p>{strings.probeEmpty}</p>
      ) : (
        <ul data-testid="probe-list" className="list-disc pl-6 text-lg">
          {entries.map((entry) => (
            <li key={entry.id}>
              {entry.text} ({strings.probeSavedUnder} {entry.buildId})
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
