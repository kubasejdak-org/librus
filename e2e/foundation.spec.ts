import { expect, test } from "@playwright/test";
import { addClass, addStudent, addSubject, installOffline, switchBuild } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("creates a class, students and subjects that survive an offline reload", async ({ page, context }) => {
  await installOffline(page);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "4B" }).click();

  await addStudent(page, "2", "Testowy", "Jan");
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addSubject(page, "Matematyka");

  await page.getByRole("link", { name: "Uczniowie", exact: true }).click();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByLabel("Numer").fill("1");
  await page.getByLabel("Nazwisko").fill("Duplikat");
  await page.getByLabel("Imię").fill("Ewa");
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("zajęty");

  await context.setOffline(true);
  await page.reload();
  const rows = page.getByTestId("roster").locator("li");
  await expect(rows.first()).toContainText("Przykładowa");
  await expect(rows.nth(1)).toContainText("Testowy");
  await page.getByRole("link", { name: "Wróć do klasy" }).click();
  await page.getByRole("link", { name: "Przedmioty klasy" }).click();
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).toBeChecked();
});

test("user PIN gates the app after a reload", async ({ page }) => {
  await installOffline(page);
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await page.getByLabel("PIN (4 cyfry)").fill("1234");
  await page.getByRole("button", { name: "Ustaw PIN" }).click();
  await expect(page.getByTestId("pin-state")).toHaveText("PIN użytkownika: ustawiony");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Podaj kod" })).toBeVisible();
  await page.getByLabel("PIN (4 cyfry)").fill("0000");
  await page.getByRole("button", { name: "Odblokuj" }).click();
  await expect(page.getByRole("alert")).toHaveText("Nieprawidłowy PIN.");

  await page.getByLabel("PIN (4 cyfry)").fill("1234");
  await page.getByRole("button", { name: "Odblokuj" }).click();
  await expect(page.getByRole("heading", { name: "Ustawienia" })).toBeVisible();
});

test("parent PIN gates the settings", async ({ page }) => {
  await installOffline(page);
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await page.getByRole("button", { name: "PIN rodzica" }).click();
  await page.getByLabel("PIN (4 cyfry)").fill("4321");
  await page.getByRole("button", { name: "Ustaw PIN" }).click();
  await expect(page.getByTestId("pin-state")).toHaveText("PIN rodzica: ustawiony");

  await page.getByRole("link", { name: "Klasy" }).click();
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await expect(page.getByRole("heading", { name: "Dostęp dla rodzica" })).toBeVisible();
  await page.getByLabel("PIN rodzica").fill("1111");
  await page.getByRole("button", { name: "Potwierdź" }).click();
  await expect(page.getByRole("alert")).toHaveText("Nieprawidłowy PIN.");
  await page.getByLabel("PIN rodzica").fill("4321");
  await page.getByRole("button", { name: "Potwierdź" }).click();
  await expect(page.getByRole("heading", { name: "Ustawienia" })).toBeVisible();
});

test("backup exported from one browser profile can be imported into another", async ({ page, browser }, testInfo) => {
  await installOffline(page);
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  await addStudent(page, "1", "Testowy", "Jan");

  await page.getByRole("link", { name: "Ustawienia" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Zapisz kopię zapasową" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^librus-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = testInfo.outputPath("backup.json");
  await download.saveAs(file);
  await expect(page.getByTestId("last-backup")).not.toHaveText("jeszcze nie wykonano");

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await fresh.goto(`http://localhost:${process.env.E2E_PORT ?? 4173}/librus/#/ustawienia`);

  const bad = testInfo.outputPath("bad.json");
  await (await import("node:fs/promises")).writeFile(bad, '{"format":"nope"}');
  await fresh.getByLabel("Plik kopii zapasowej").setInputFiles(bad);
  await expect(fresh.getByRole("alert")).toContainText("To nie jest plik kopii zapasowej");

  await fresh.getByLabel("Plik kopii zapasowej").setInputFiles(file);
  await fresh.getByRole("button", { name: "Tak, zastąp dane" }).click();
  await expect(fresh.getByText("Kopia zapasowa została wczytana.")).toBeVisible();

  await fresh.getByRole("link", { name: "Klasy" }).click();
  await fresh.getByRole("link", { name: "1A" }).click();
  await expect(fresh.getByTestId("roster")).toContainText("Testowy");
  await context.close();
});
