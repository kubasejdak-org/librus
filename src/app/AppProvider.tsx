import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { getThemeColors, themeForeground } from "@/features/school/theme";
import type { Settings } from "@/features/school/types";
import { openDb, type Db } from "@/infrastructure/database/db";
import { ensureInitialData, getSettings } from "@/infrastructure/database/schoolRepository";
import { resetAppData } from "@/infrastructure/database/resetRepository";
import { strings } from "@/shared/strings";
import { AppContext } from "./context";
import { UnlockPage } from "./UnlockPage";

type State =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; db: Db; settings: Settings };

async function load(): Promise<State> {
  const result = await openDb();
  if (!result.ok) {
    console.error("[db] open failed", result.error);
    return { status: "error", message: result.error instanceof Error ? result.error.message : String(result.error) };
  }
  try {
    const settings = await ensureInitialData(result.db);
    return { status: "ready", db: result.db, settings };
  } catch (error) {
    console.error("[db] initialization failed", error);
    result.db.close();
    return { status: "error", message: error instanceof Error ? error.message : String(error) };
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [unlockedAt, setUnlockedAt] = useState<number | null>(null);
  const [lockVersion, setLockVersion] = useState(0);
  const currentLockVersion = useRef(0);
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const lock = () => {
      // Commit before a backgrounded page can be frozen or stored in the back-forward cache.
      currentLockVersion.current += 1;
      flushSync(() => setLockVersion(currentLockVersion.current));
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") lock();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", lock);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", lock);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    load().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reloadSettings = useCallback(async () => {
    const db = state.status === "ready" ? state.db : null;
    if (!db) return;
    const settings = await getSettings(db);
    if (settings) setState({ status: "ready", db, settings });
  }, [state]);

  if (state.status === "loading") return <p className="p-4 text-lg">{strings.loading}</p>;

  if (state.status === "error") {
    return (
      <main className="mx-auto max-w-3xl space-y-4 p-4" role="alert">
        <h1 className="text-2xl font-bold">{strings.dbErrorTitle}</h1>
        <p className="text-lg">{strings.dbErrorBody}</p>
        <details>
          <summary className="min-h-12 cursor-pointer text-lg">{strings.dbErrorDetails}</summary>
          <pre className="whitespace-pre-wrap">{state.message}</pre>
        </details>
        <Button
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}
        >
          {strings.retry}
        </Button>
      </main>
    );
  }

  const { db, settings } = state;
  const isLocked = Boolean(settings.userPin && unlockedAt !== lockVersion);
  const { primary, light } = getThemeColors(settings);
  const theme = {
    "--app-theme-color": primary,
    "--app-theme-foreground": themeForeground(primary),
    "--app-theme-light": light,
    "--app-theme-light-foreground": themeForeground(light),
  } as CSSProperties;
  const value = {
    db,
    settings,
    reloadSettings,
    resetData: async (pin: string) => {
      const freshSettings = await resetAppData(db, pin);
      setUnlockedAt(null);
      setParentUnlocked(false);
      setState({ status: "ready", db, settings: freshSettings });
    },
    isLocked,
    unlock: () => {
      // A PIN check that started before backgrounding cannot unlock the next session.
      if (currentLockVersion.current === lockVersion && document.visibilityState === "visible") {
        setUnlockedAt(lockVersion);
      }
    },
    parentUnlocked,
    unlockParent: () => setParentUnlocked(true),
    lockParent: () => setParentUnlocked(false),
  };
  return (
    <AppContext.Provider value={value}>
      <div style={theme}>
        <div hidden={isLocked}>{(!isLocked || unlockedAt !== null) && children}</div>
        {isLocked && <UnlockPage key={lockVersion} />}
      </div>
    </AppContext.Provider>
  );
}
