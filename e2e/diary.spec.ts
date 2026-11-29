import { expect, test } from "@playwright/test";
import { addClass, addStudent, installOffline, switchBuild } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("runs a pretend school day: lesson from the timetable, attendance, grade, remark, history", async ({
  page,
  context,
}) => {
  await installOffline(page);
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  const classId = /klasy\/([^/]+)/.exec(page.url())![1];
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addStudent(page, "2", "Testowy", "Jan");
  await page.getByLabel("Nazwa przedmiotu", { exact: true }).fill("Matematyka");
  await page.getByRole("button", { name: "Dodaj przedmiot" }).click();
  await expect(page.getByTestId("subject-list")).toContainText("Matematyka");

  await page.getByRole("link", { name: "Plan lekcji" }).click();
  await page.getByLabel("Przedmiot", { exact: true }).selectOption({ label: "Matematyka" });
  await page.getByLabel("Początek (GG:MM)").fill("08:00");
  await page.getByLabel("Koniec (GG:MM)").fill("08:45");
  await page.getByRole("button", { name: "Dodaj do planu" }).click();
  await expect(page.getByText("08:00–08:45 Matematyka")).toBeVisible();

  await page.goto(`./#/klasy/${classId}/dzien/2026-11-30`);
  await expect(page.getByTestId("day-label")).toContainText("poniedziałek");
  await page.getByRole("button", { name: "Rozpocznij lekcję: 08:00 Matematyka" }).click();
  await expect(page.getByRole("heading", { name: "Lekcja: Matematyka" })).toBeVisible();

  await page.getByLabel("Temat lekcji").fill("Ułamki");
  await page.getByRole("button", { name: "Zapisz lekcję" }).click();
  await expect(page.getByRole("status")).toHaveText("Zapisano.");

  await expect(page.getByTestId("status-1")).toHaveText("Nie oznaczono");
  await page.getByRole("button", { name: "Spóźniony: Przykładowa Anna" }).click();
  await expect(page.getByTestId("status-1")).toHaveText("Spóźniony");
  await page.getByRole("button", { name: "Nieobecny cały dzień: Testowy Jan" }).click();
  await expect(page.getByTestId("status-2")).toHaveText("Nieobecny");
  await page.getByRole("button", { name: "Obecny: Przykładowa Anna", exact: true }).click();
  await expect(page.getByTestId("status-1")).toHaveText("Obecny");

  await page.getByLabel("Uczeń").selectOption({ label: "1. Przykładowa Anna" });
  await page.getByLabel("Ocena", { exact: true }).selectOption("5");
  await page.getByLabel("Znak").selectOption("+");
  await page.getByLabel("Powód lub rodzaj").fill("kartkówka");
  await page.getByRole("button", { name: "Dodaj ocenę", exact: true }).click();

  await page.getByRole("link", { name: "Wróć do dnia" }).click();
  await expect(page.getByTestId("lesson-list")).toContainText("Ułamki");
  await expect(page.getByTestId("lesson-list")).toContainText("Nieobecny: 1");
  await expect(page.getByRole("heading", { name: "Matematyka", level: 4 })).toBeVisible();
  await expect(page.getByText("Przykładowa Anna: 5+")).toBeVisible();

  await page.getByRole("button", { name: "Następny dzień" }).click();
  await expect(page.getByText("Tego dnia nie ma jeszcze lekcji.")).toBeVisible();

  await context.setOffline(true);
  await page.goto(`./#/klasy/${classId}/dzien/2026-11-30`);
  await page.reload();
  await expect(page.getByTestId("lesson-list")).toContainText("Ułamki");

  await page.getByRole("link", { name: "Wróć do klasy" }).click();
  await page.getByRole("link", { name: "Przykładowa" }).click();
  await expect(page.getByTestId("attendance-counts")).toContainText("Obecny: 1");
  await page.getByLabel("Treść").fill("Rozmowa na lekcji");
  await page.getByRole("button", { name: "Dodaj wpis" }).click();
  await expect(page.getByTestId("behavior-counts")).toHaveText("Uwagi: 1, Pochwały: 0");

  const grades = page.getByRole("region", { name: "Oceny" });
  await expect(grades).toContainText("5+");
  await grades.getByRole("button", { name: "Usuń" }).click();
  await grades.getByRole("button", { name: "Potwierdź usunięcie" }).click();
  await expect(page.getByText("Brak ocen.")).toBeVisible();
});
