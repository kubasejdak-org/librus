export type AppPhase = "launch" | "hidden" | "visible";

export interface UpdateState {
  updateWaiting: boolean;
  phase: AppPhase;
  hasUnsavedChanges: boolean;
}

// A waiting build may be activated only at a safe boundary: a fresh launch or a hidden app, with nothing unsaved.
export function shouldActivateWaitingUpdate({ updateWaiting, phase, hasUnsavedChanges }: UpdateState): boolean {
  return updateWaiting && !hasUnsavedChanges && (phase === "launch" || phase === "hidden");
}

// After a new build takes control, this client reloads only when it has nothing unsaved.
export function shouldReloadAfterControllerChange(hasUnsavedChanges: boolean): boolean {
  return !hasUnsavedChanges;
}
