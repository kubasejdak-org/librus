import { useCallback, useEffect, useState } from "react";
import { DomainError } from "@/infrastructure/database/schoolRepository";
import { strings } from "@/shared/strings";

// Loads async data when `deps` change and exposes a manual `reload`.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => {
        if (!cancelled) setState({ data, failed: false });
      },
      (error: unknown) => {
        console.error("[load] failed", error);
        if (!cancelled) setState({ data: null, failed: true });
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { data: state.data, failed: state.failed, reload };
}

export function describeError(error: unknown): string {
  return error instanceof DomainError ? error.message : strings.genericError;
}
