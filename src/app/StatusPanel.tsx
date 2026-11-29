import { useEffect, useState } from "react";
import { strings } from "@/shared/strings";
import { useOnline, useServiceWorkerStatus } from "./pwa/hooks";

type StorageState = "unsupported" | "persisted" | "notPersisted";

async function requestPersistentStorage(): Promise<StorageState> {
  if (!navigator.storage?.persist) return "unsupported";
  const persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  return persisted ? "persisted" : "notPersisted";
}

export function StatusPanel() {
  const online = useOnline();
  const swStatus = useServiceWorkerStatus();
  const [storage, setStorage] = useState<StorageState | null>(null);

  useEffect(() => {
    requestPersistentStorage().then(setStorage, () => setStorage("unsupported"));
  }, []);

  return (
    <dl className="space-y-2 rounded-md border-2 border-black p-4 text-lg">
      <div>
        <dt className="font-semibold">{strings.buildId}</dt>
        <dd data-testid="build-id">{__BUILD_ID__}</dd>
      </div>
      <div>
        <dd data-testid="online-status">{online ? strings.online : strings.offline}</dd>
      </div>
      <div>
        <dt className="font-semibold">{strings.swStatusLabel}</dt>
        <dd data-testid="sw-status">{strings.sw[swStatus]}</dd>
      </div>
      <div>
        <dt className="font-semibold">{strings.storageLabel}</dt>
        <dd data-testid="storage-status">{storage ? strings.storage[storage] : "…"}</dd>
      </div>
    </dl>
  );
}
