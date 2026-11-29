export type ServiceWorkerStatus =
  "unsupported" | "registering" | "active" | "updateWaiting" | "updateDeferred" | "error";

type Listener = () => void;

let status: ServiceWorkerStatus = "registering";
const listeners = new Set<Listener>();

export function getServiceWorkerStatus(): ServiceWorkerStatus {
  return status;
}

export function setServiceWorkerStatus(next: ServiceWorkerStatus) {
  if (status === next) return;
  status = next;
  listeners.forEach((listener) => listener());
}

export function subscribeServiceWorkerStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
