import { expect, test, type Page } from "@playwright/test";
import { addClass, installOffline, switchBuild } from "./helpers";

async function setVisibility(page: Page, state: "hidden" | "visible") {
  await page.evaluate((visibility) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: visibility });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
}

test("requires the PIN on each return and preserves the open draft offline", async ({ page, context }) => {
  await switchBuild(page, "A");
  await installOffline(page);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await page.getByLabel("PIN (4 cyfry)").fill("1234");
  await page.getByRole("button", { name: "Ustaw PIN" }).click();
  await expect(page.getByTestId("pin-state")).toHaveText("PIN użytkownika: ustawiony");

  await page.getByRole("link", { name: "Klasy", exact: true }).click();
  await page.getByRole("button", { name: "Nowa klasa" }).click();
  const draft = page.getByLabel("Nazwa klasy", { exact: true });
  await draft.fill("Niezapisana klasa");
  await context.setOffline(true);

  await setVisibility(page, "hidden");
  await expect(draft).toBeHidden();
  await setVisibility(page, "visible");
  const pin = page.getByLabel("PIN (4 cyfry)");
  const unlock = page.getByRole("button", { name: "Odblokuj" });
  await expect(pin).toBeFocused();
  await pin.fill("0000");
  await unlock.click();
  await expect(page.getByRole("alert")).toHaveText("Nieprawidłowy PIN.");
  await expect(draft).toBeHidden();
  await pin.fill("1234");
  await unlock.click();
  await expect(draft).toHaveValue("Niezapisana klasa");

  // A separate trip to the background requires another unlock.
  await setVisibility(page, "hidden");
  await setVisibility(page, "visible");
  await expect(pin).toHaveValue("");
  await expect(draft).toBeHidden();
  await pin.fill("1234");
  await unlock.click();
  await expect(draft).toHaveValue("Niezapisana klasa");
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();

  // A top-layer confirmation must not obscure the unlock page.
  await page.getByRole("link", { name: "4B", exact: true }).click();
  await page.getByRole("button", { name: "Usuń klasę" }).click();
  const removal = page.getByRole("dialog");
  await expect(removal).toBeVisible();
  await setVisibility(page, "hidden");
  await setVisibility(page, "visible");
  await expect(removal).toBeHidden();
  await pin.fill("1234");
  await unlock.click();
  await expect(removal).toBeVisible();
  await removal.getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("heading", { name: "Klasa 4B" })).toBeVisible();
});

test.describe("touch unlock screen", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });

  test("accepts keypad digits and corrections on a narrow phone viewport", async ({ page }) => {
    await switchBuild(page, "A");
    await installOffline(page);
    await page.getByRole("link", { name: "Ustawienia" }).click();
    await page.getByLabel("PIN (4 cyfry)").fill("1034");
    await page.getByRole("button", { name: "Ustaw PIN" }).click();
    await expect(page.getByTestId("pin-state")).toHaveText("PIN użytkownika: ustawiony");

    await page.reload();
    await expect(page.getByRole("heading", { name: "Podaj kod" })).toBeVisible();
    const keypad = page.getByRole("group", { name: "Klawiatura numeryczna" });
    for (const digit of "109") {
      await keypad.getByRole("button", { name: digit, exact: true }).tap();
    }
    await keypad.getByRole("button", { name: "Usuń ostatnią cyfrę" }).tap();
    for (const digit of "34") {
      await keypad.getByRole("button", { name: digit, exact: true }).tap();
    }

    await expect(page.getByLabel("PIN (4 cyfry)")).toHaveValue("1034");
    const sizes = await page.evaluate(() => [
      document.documentElement.clientWidth,
      document.documentElement.scrollWidth,
    ]);
    expect(sizes[0]).toBe(sizes[1]);
    await page.getByRole("button", { name: "Odblokuj" }).tap();
    await expect(page.getByRole("heading", { name: "Ustawienia" })).toBeVisible();
  });
});
