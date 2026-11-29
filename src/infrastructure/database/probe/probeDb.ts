// TEMPORARY Stage 0 probe. Remove it, and delete the `librus-probe` database, before production data use.
import Dexie, { type EntityTable } from "dexie";

export interface ProbeEntry {
  id?: number;
  text: string;
  buildId: string;
  savedAt: string;
}

export const PROBE_DB_NAME = "librus-probe";

export function createProbeDb(name: string = PROBE_DB_NAME) {
  const db = new Dexie(name) as Dexie & { entries: EntityTable<ProbeEntry, "id"> };
  db.version(1).stores({ entries: "++id, savedAt" });
  return db;
}

export type ProbeDb = ReturnType<typeof createProbeDb>;

export async function saveProbe(db: ProbeDb, text: string, buildId: string): Promise<void> {
  await db.entries.add({ text, buildId, savedAt: new Date().toISOString() });
}

export function listProbes(db: ProbeDb): Promise<ProbeEntry[]> {
  return db.entries.orderBy("savedAt").toArray();
}

export async function clearProbes(db: ProbeDb): Promise<void> {
  await db.entries.clear();
}
