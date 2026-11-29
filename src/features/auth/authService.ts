import type { Db } from "@/infrastructure/database/db";
import { updateSettings } from "@/infrastructure/database/schoolRepository";
import type { Settings } from "@/features/school/types";
import { hashPin, verifyPin } from "./pin";

export type PinKind = "user" | "parent";

const field = (kind: PinKind) => (kind === "user" ? "userPin" : "parentPin");

export async function checkPin(settings: Settings, kind: PinKind, pin: string): Promise<boolean> {
  const stored = settings[field(kind)];
  return stored ? verifyPin(pin, stored) : true;
}

export async function setPin(db: Db, kind: PinKind, pin: string): Promise<void> {
  await updateSettings(db, { [field(kind)]: await hashPin(pin) });
}

export async function clearPin(db: Db, kind: PinKind): Promise<void> {
  await updateSettings(db, { [field(kind)]: null });
}
