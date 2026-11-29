import { Workbox } from "workbox-window";
import { hasUnsavedChanges, subscribeUnsavedChanges } from "./unsavedChanges";
import { setServiceWorkerStatus } from "./updateStatus";
import { shouldActivateWaitingUpdate, shouldReloadAfterControllerChange, type AppPhase } from "./updatePolicy";

const LAUNCH_WINDOW_MS = 10_000;
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

function currentPhase(): AppPhase {
  if (document.visibilityState === "hidden") return "hidden";
  return performance.now() < LAUNCH_WINDOW_MS ? "launch" : "visible";
}

export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    setServiceWorkerStatus("unsupported");
    return;
  }

  const wb = new Workbox(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
  let updateWaiting = false;
  let reloadPending = false;

  const tryActivate = () => {
    if (!updateWaiting) return;
    const state = { updateWaiting, phase: currentPhase(), hasUnsavedChanges: hasUnsavedChanges() };
    if (shouldActivateWaitingUpdate(state)) {
      console.info("[sw] activating waiting update");
      wb.messageSkipWaiting();
    } else {
      setServiceWorkerStatus(state.hasUnsavedChanges ? "updateDeferred" : "updateWaiting");
    }
  };

  const tryReload = () => {
    if (!reloadPending) return;
    if (shouldReloadAfterControllerChange(hasUnsavedChanges())) {
      console.info("[sw] reloading into new build");
      window.location.reload();
    } else {
      setServiceWorkerStatus("updateDeferred");
    }
  };

  wb.addEventListener("waiting", () => {
    updateWaiting = true;
    tryActivate();
  });
  wb.addEventListener("controlling", (event) => {
    // The first activation of a fresh install is not an update.
    if (event.isUpdate) {
      reloadPending = true;
      tryReload();
    }
  });
  wb.addEventListener("activated", (event) => {
    if (!event.isUpdate) setServiceWorkerStatus("active");
  });

  subscribeUnsavedChanges(() => {
    tryActivate();
    tryReload();
  });

  const checkForUpdate = () => {
    wb.update().catch((error: unknown) => console.warn("[sw] update check failed", error));
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForUpdate();
    else tryActivate();
  });
  window.setInterval(() => {
    if (document.visibilityState === "visible") checkForUpdate();
  }, UPDATE_CHECK_INTERVAL_MS);

  wb.register()
    .then((registration) => {
      if (registration && !updateWaiting && navigator.serviceWorker.controller) setServiceWorkerStatus("active");
      checkForUpdate();
    })
    .catch((error: unknown) => {
      console.error("[sw] registration failed", error);
      setServiceWorkerStatus("error");
    });
}
