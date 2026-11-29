import { expect, test, type Page } from "@playwright/test";

const server = "http://localhost:4173";

async function switchBuild(page: Page, to: "A" | "B") {
  await page.request.get(`${server}/__switch?to=${to}`);
}

async function waitForOfflineReady(page: Page) {
  await expect(page.getByTestId("sw-status")).toHaveText("gotowa do pracy offline");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
}

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("shows the Polish shell with the build identifier and hash routing", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
  await expect(page.getByRole("heading", { name: "Wersja testowa (etap 0)" })).toBeVisible();

  await page.goto("./#/diagnostyka");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Diagnostyka" })).toBeVisible();
});

test("launches offline and keeps IndexedDB data", async ({ page, context }) => {
  await page.goto("./");
  await waitForOfflineReady(page);
  await page.reload();

  await page.getByLabel("Tekst wpisu").fill("zapis offline");
  await page.getByRole("button", { name: "Zapisz wpis" }).click();
  await expect(page.getByTestId("probe-list")).toContainText("zapis offline");

  await context.setOffline(true);
  await page.goto("./#/diagnostyka");
  await page.reload();
  await expect(page.getByTestId("online-status")).toHaveText("Połączenie: offline");
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");

  await page.goto("./");
  await expect(page.getByTestId("probe-list")).toContainText("zapis offline");
});

test("activates a later build on a fresh launch without a prompt and keeps stored data", async ({ page }) => {
  await page.goto("./");
  await waitForOfflineReady(page);
  await page.reload();
  await page.getByLabel("Tekst wpisu").fill("przetrwa aktualizację");
  await page.getByRole("button", { name: "Zapisz wpis" }).click();
  await expect(page.getByTestId("probe-list")).toContainText("przetrwa aktualizację");

  await switchBuild(page, "B");
  await page.goto("./");

  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
  await expect(page.getByTestId("probe-list")).toContainText("przetrwa aktualizację (zapisano w wersji e2e-build-A)");
});

test("does not interrupt unsaved edits and updates once they are discarded", async ({ page }) => {
  await page.goto("./");
  await waitForOfflineReady(page);
  await page.reload();

  await page.getByRole("textbox", { name: "Notatka" }).fill("niezapisany tekst");
  await expect(page.getByTestId("unsaved-badge")).toBeVisible();

  await switchBuild(page, "B");
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });

  await expect(page.getByTestId("sw-status")).toHaveText("aktualizacja odłożona do czasu zapisania zmian");
  await page.waitForTimeout(2_000);
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
  await expect(page.getByRole("textbox", { name: "Notatka" })).toHaveValue("niezapisany tekst");

  await page.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
});

test("a client with unsaved edits is not reloaded when another client activates the update", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await waitForOfflineReady(page);
  await page.reload();
  await page.getByRole("textbox", { name: "Notatka" }).fill("w trakcie pisania");

  await switchBuild(page, "B");
  const other = await context.newPage();
  await other.goto("./");
  await expect(other.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });

  await page.waitForTimeout(2_000);
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");
  await expect(page.getByRole("textbox", { name: "Notatka" })).toHaveValue("w trakcie pisania");

  await page.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
});

test("activates a waiting update when the app goes to the background", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("./");
  await waitForOfflineReady(page);
  await page.reload();

  await page.getByRole("textbox", { name: "Notatka" }).fill("chwilowo niezapisane");
  await switchBuild(page, "B");
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await expect(page.getByTestId("sw-status")).toHaveText("aktualizacja odłożona do czasu zapisania zmian");

  // Leave the launch window so only the background boundary can activate the update.
  await page.waitForTimeout(11_000);
  await page.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(page.getByTestId("sw-status")).toHaveText("nowa wersja oczekuje na aktywację");
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-A");

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByTestId("build-id")).toHaveText("e2e-build-B", { timeout: 20_000 });
});
