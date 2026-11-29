import { expect, test } from "@playwright/test";
import { addClass, installOffline, switchBuild } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

async function typeUnsavedSchoolName(page: import("@playwright/test").Page, value: string) {
  await page.goto("./#/ustawienia");
  await page.getByLabel("Nazwa szkoły").fill(value);
}

async function triggerUpdateCheck(page: import("@playwright/test").Page) {
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
}

test("shows the empty Polish start screen and the build identifier", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Klasy" })).toBeVisible();
  await expect(page.getByText("Nie ma jeszcze żadnych klas")).toBeVisible();
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
});

test("launches offline with a deep link and keeps stored data", async ({ page, context }) => {
  await installOffline(page);
  await addClass(page, "1A");

  await context.setOffline(true);
  await page.goto("./#/ustawienia");
  await page.reload();
  await expect(page.getByTestId("online-status")).toHaveText("Połączenie: offline");
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");

  await page.goto("./#/");
  await expect(page.getByTestId("class-list")).toContainText("1A");
});

test("activates a later build on a fresh launch without a prompt and keeps stored data", async ({ page }) => {
  await installOffline(page);
  await addClass(page, "1A");

  await switchBuild(page, "B");
  await page.goto("./");

  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
  await expect(page.getByTestId("class-list")).toContainText("1A");
});

test("does not interrupt unsaved edits and updates once they are saved", async ({ page }) => {
  await installOffline(page);
  await typeUnsavedSchoolName(page, "Niezapisana nazwa");

  await switchBuild(page, "B");
  await triggerUpdateCheck(page);

  await expect(page.getByTestId("sw-status")).toHaveText("aktualizacja odłożona do czasu zapisania zmian");
  await page.waitForTimeout(2_000);
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
  await expect(page.getByLabel("Nazwa szkoły")).toHaveValue("Niezapisana nazwa");

  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
  await expect(page.getByLabel("Nazwa szkoły")).toHaveValue("Niezapisana nazwa");
});

test("a client with unsaved edits is not reloaded when another client activates the update", async ({
  page,
  context,
}) => {
  await installOffline(page);
  await typeUnsavedSchoolName(page, "W trakcie pisania");

  await switchBuild(page, "B");
  const other = await context.newPage();
  await other.goto("./");
  await expect(other.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });

  await page.waitForTimeout(2_000);
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
  await expect(page.getByLabel("Nazwa szkoły")).toHaveValue("W trakcie pisania");

  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
});

test("activates a waiting update when the app goes to the background", async ({ page }) => {
  test.setTimeout(60_000);
  await installOffline(page);
  await typeUnsavedSchoolName(page, "Chwilowo niezapisane");
  await switchBuild(page, "B");
  await triggerUpdateCheck(page);
  await expect(page.getByTestId("sw-status")).toHaveText("aktualizacja odłożona do czasu zapisania zmian");

  // Leave the launch window so only the background boundary can activate the update.
  await page.waitForTimeout(11_000);
  await page.getByLabel("Nazwa szkoły").fill("Moja szkoła");
  await expect(page.getByTestId("sw-status")).toHaveText("nowa wersja oczekuje na aktywację");
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
});
