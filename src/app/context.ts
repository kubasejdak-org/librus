import { createContext, useContext } from "react";
import type { Settings } from "@/features/school/types";
import type { Db } from "@/infrastructure/database/db";

export interface AppContextValue {
  db: Db;
  settings: Settings;
  reloadSettings: () => Promise<void>;
  resetData: (pin: string) => Promise<void>;
  isLocked: boolean;
  unlock: () => void;
  parentUnlocked: boolean;
  unlockParent: () => void;
  lockParent: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}
