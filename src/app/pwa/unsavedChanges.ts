type Listener = () => void;

let dirty = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function hasUnsavedChanges(): boolean {
  return dirty;
}

export function markDirty() {
  if (dirty) return;
  dirty = true;
  emit();
}

export function markClean() {
  if (!dirty) return;
  dirty = false;
  emit();
}

export function subscribeUnsavedChanges(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
