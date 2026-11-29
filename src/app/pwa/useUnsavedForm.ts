import { useEffect } from "react";
import { markClean, markDirty } from "./unsavedChanges";

// Marks the app as having unsaved edits while a form holds pending input. Safe for several forms at once.
let dirtyForms = 0;

export function useUnsavedForm(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    dirtyForms += 1;
    markDirty();
    return () => {
      dirtyForms -= 1;
      if (dirtyForms === 0) markClean();
    };
  }, [isDirty]);
}
