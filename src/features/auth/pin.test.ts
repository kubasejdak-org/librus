import { describe, expect, it } from "vitest";
import { hashPin, verifyPin } from "./pin";

describe("PIN hashing", () => {
  it("verifies the correct PIN only and does not store it in clear text", async () => {
    const stored = await hashPin("1234");
    expect(JSON.stringify(stored)).not.toContain("1234");
    expect(await verifyPin("1234", stored)).toBe(true);
    expect(await verifyPin("4321", stored)).toBe(false);
  });

  it("uses a different salt every time", async () => {
    expect((await hashPin("1234")).salt).not.toBe((await hashPin("1234")).salt);
  });
});
