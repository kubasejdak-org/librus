import { afterEach, describe, expect, it, vi } from "vitest";
import { hasUnsavedChanges, markClean, markDirty, subscribeUnsavedChanges } from "./unsavedChanges";

describe("unsaved changes store", () => {
  afterEach(() => markClean());

  it("notifies subscribers only on transitions", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeUnsavedChanges(listener);

    markDirty();
    markDirty();
    expect(hasUnsavedChanges()).toBe(true);
    markClean();
    markClean();
    expect(hasUnsavedChanges()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    markDirty();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
