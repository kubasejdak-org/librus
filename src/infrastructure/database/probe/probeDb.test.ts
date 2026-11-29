import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearProbes, createProbeDb, listProbes, saveProbe, type ProbeDb } from "./probeDb";

describe("probe database", () => {
  let db: ProbeDb;

  beforeEach(() => {
    db = createProbeDb(`probe-${Math.random()}`);
  });

  afterEach(async () => {
    await db.delete();
  });

  it("reads back saved entries with their build id", async () => {
    await saveProbe(db, "pierwszy", "v0.1.0-1-gabc1234");
    await saveProbe(db, "drugi", "v0.1.0-2-gdef5678");

    const entries = await listProbes(db);

    expect(entries.map((entry) => [entry.text, entry.buildId])).toEqual([
      ["pierwszy", "v0.1.0-1-gabc1234"],
      ["drugi", "v0.1.0-2-gdef5678"],
    ]);
  });

  it("keeps entries after the database connection is reopened", async () => {
    const name = db.name;
    await saveProbe(db, "trwały", "id");
    db.close();

    const reopened = createProbeDb(name);
    expect(await listProbes(reopened)).toHaveLength(1);
    db = reopened;
  });

  it("removes all entries on clear", async () => {
    await saveProbe(db, "do usunięcia", "id");
    await clearProbes(db);
    expect(await listProbes(db)).toEqual([]);
  });
});
