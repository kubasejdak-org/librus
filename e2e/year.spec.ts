import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { addClass, addStudent, installOffline, switchBuild } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("completes a school year: final results, points, PDFs offline and a new year", async ({
  page,
  context,
}, testInfo) => {
  await installOffline(page);
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  await addStudent(page, "1", "Żółć", "Anna");
  await addStudent(page, "2", "Testowy", "Jan");
  await addStudent(page, "3", "Fikcyjna", "Ola");
  await page.getByLabel("Nazwa przedmiotu", { exact: true }).fill("Matematyka");
  await page.getByRole("button", { name: "Dodaj przedmiot" }).click();
  await expect(page.getByTestId("subject-list")).toContainText("Matematyka");

  await page.getByRole("link", { name: "Koniec roku" }).click();
  const anna = page.getByRole("region", { name: "Żółć Anna" });
  await anna.getByLabel("Ocena końcowa: Matematyka").selectOption("5");
  await anna.getByLabel("Zachowanie: Żółć Anna").selectOption("wzorowe");
  await anna.getByLabel("Liczba punktów").fill("5");
  await anna.getByLabel("Za co").fill("praca");
  await anna.getByRole("button", { name: "Dodaj punkty" }).click();
  await expect(page.getByTestId("points-total-1")).toHaveText("Suma punktów: 5");
  await anna.getByLabel("Liczba punktów").fill("-2");
  await anna.getByRole("button", { name: "Dodaj punkty" }).click();
  await expect(page.getByTestId("points-total-1")).toHaveText("Suma punktów: 3");
  await anna.getByLabel("Decyzja: Żółć Anna").selectOption("promote");
  await page.getByRole("region", { name: "Testowy Jan" }).getByLabel("Decyzja: Testowy Jan").selectOption("repeat");

  await context.setOffline(true);
  const certificate = page.waitForEvent("download");
  await anna.getByRole("button", { name: /Pobierz świadectwo/ }).click();
  const download = await certificate;
  expect(download.suggestedFilename()).toBe("swiadectwo-1.pdf");
  const file = testInfo.outputPath("certificate.pdf");
  await download.saveAs(file);
  expect((await readFile(file)).subarray(0, 5).toString()).toBe("%PDF-");
  await testInfo.attach("certificate.pdf", { path: file });

  const trip = page.waitForEvent("download");
  await page.getByRole("button", { name: "Pobierz kartę wycieczki (PDF)" }).click();
  expect((await trip).suggestedFilename()).toBe("karta-wycieczki.pdf");
  await context.setOffline(false);

  await page.goto("./#/nowy-rok");
  await expect(page.getByLabel("Nazwa nowego roku")).toHaveValue(/2027\/2028/);
  await expect(page.getByLabel("Żółć Anna")).toHaveValue("promote");
  await page.getByRole("button", { name: "Rozpocznij nowy rok", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Wybierz decyzję dla każdego ucznia.");
  await page.getByLabel("Fikcyjna Ola").selectOption("leave");
  await page.getByRole("button", { name: "Rozpocznij nowy rok", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Podaj nazwę nowej klasy");
  await page.getByLabel("Nazwa nowej klasy dla uczniów przechodzących z klasy 1A").fill("2A");
  await page.getByRole("button", { name: "Rozpocznij nowy rok", exact: true }).click();
  await page.getByRole("button", { name: "Tak, rozpocznij nowy rok" }).click();

  await expect(page.getByTestId("class-list")).toContainText("2A");
  await expect(page.getByTestId("class-list")).toContainText("1A");
  await page.getByRole("link", { name: "2A" }).click();
  await expect(page.getByTestId("roster")).toContainText("Żółć");
  await expect(page.getByTestId("roster")).not.toContainText("Testowy");
  await expect(page.getByTestId("subject-list")).toContainText("Matematyka");
  await page.getByRole("link", { name: "Wróć do klas" }).click();
  await page.getByRole("link", { name: "1A" }).click();
  await expect(page.getByTestId("roster")).toContainText("Testowy");
  await expect(page.getByTestId("roster")).not.toContainText("Fikcyjna");

  await page.getByRole("link", { name: "Ustawienia" }).click();
  await expect(page.getByLabel("Nazwa roku szkolnego")).toHaveValue(/2027\/2028/);
});
