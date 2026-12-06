import Dexie from "dexie";
import { verifyPin } from "@/features/auth/pin";
import { strings } from "@/shared/strings";
import type { Db } from "./db";
import { DomainError, ensureInitialData, getSettings } from "./schoolRepository";

export async function resetAppData(db: Db, pin: string) {
  return db.transaction("rw", db.tables, async () => {
    const settings = await getSettings(db);
    if (!settings?.parentPin) throw new DomainError(strings.resetNeedsPin);
    if (!(await Dexie.waitFor(verifyPin(pin, settings.parentPin)))) throw new DomainError(strings.wrongPin);

    await Promise.all(db.tables.map((table) => table.clear()));
    return ensureInitialData(db);
  });
}
