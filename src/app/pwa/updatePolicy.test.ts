import { describe, expect, it } from "vitest";
import { shouldActivateWaitingUpdate, shouldReloadAfterControllerChange } from "./updatePolicy";

describe("shouldActivateWaitingUpdate", () => {
  it("activates on launch when clean", () => {
    expect(shouldActivateWaitingUpdate({ updateWaiting: true, phase: "launch", hasUnsavedChanges: false })).toBe(true);
  });

  it("activates when hidden and clean", () => {
    expect(shouldActivateWaitingUpdate({ updateWaiting: true, phase: "hidden", hasUnsavedChanges: false })).toBe(true);
  });

  it("never activates with unsaved changes", () => {
    expect(shouldActivateWaitingUpdate({ updateWaiting: true, phase: "launch", hasUnsavedChanges: true })).toBe(false);
    expect(shouldActivateWaitingUpdate({ updateWaiting: true, phase: "hidden", hasUnsavedChanges: true })).toBe(false);
  });

  it("does not interrupt a visible session", () => {
    expect(shouldActivateWaitingUpdate({ updateWaiting: true, phase: "visible", hasUnsavedChanges: false })).toBe(
      false,
    );
  });

  it("does nothing without a waiting update", () => {
    expect(shouldActivateWaitingUpdate({ updateWaiting: false, phase: "launch", hasUnsavedChanges: false })).toBe(
      false,
    );
  });
});

describe("shouldReloadAfterControllerChange", () => {
  it("reloads only when clean", () => {
    expect(shouldReloadAfterControllerChange(false)).toBe(true);
    expect(shouldReloadAfterControllerChange(true)).toBe(false);
  });
});
