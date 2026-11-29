import { useSyncExternalStore } from "react";
import { hasUnsavedChanges, subscribeUnsavedChanges } from "./unsavedChanges";
import { getServiceWorkerStatus, subscribeServiceWorkerStatus } from "./updateStatus";

export function useUnsavedChanges() {
  return useSyncExternalStore(subscribeUnsavedChanges, hasUnsavedChanges);
}

export function useServiceWorkerStatus() {
  return useSyncExternalStore(subscribeServiceWorkerStatus, getServiceWorkerStatus);
}

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine);
}
