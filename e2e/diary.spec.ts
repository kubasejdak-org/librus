import { expect, test } from "@playwright/test";
import { addClass, addStudent, installOffline, switchBuild, addSubject } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("runs a pretend school day: subject lessons, attendance, grade, remark and history", async ({ page, context }) => {
  await installOffline(page);
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  const classId = /klasy\/([^/]+)/.exec(page.url())![1];
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addStudent(page, "2", "Testowy", "Jan");
  await addSubject(page, "Matematyka");
  await addSubject(page, "Plastyka");

  await page.getByRole("link", { name: "Plan lekcji" }).click();
  await page.getByLabel("Przedmiot", { exact: true }).selectOption({ label: "Matematyka" });
  await page.getByLabel("Początek (GG:MM)").fill("08:00");
  await page.getByLabel("Koniec (GG:MM)").fill("08:45");
  await page.getByRole("button", { name: "Dodaj do planu" }).click();
  await expect(page.getByText("08:00–08:45 Matematyka")).toBeVisible();

  await page.getByRole("link", { name: "Wróć do klasy" }).click();
  await page.getByRole("link", { name: "Lekcje", exact: true }).click();
  await page.getByRole("link", { name: "Matematyka", exact: true }).click();
  await page.clock.setFixedTime(new Date(2026, 10, 30, 8, 1, 5));
  await page.getByRole("button", { name: "Rozpocznij lekcję" }).click();
  await expect(page.getByRole("heading", { name: /Matematyka.*30 listopada 2026.*08:01:05/ })).toBeVisible();

  await page.getByLabel("Temat lekcji").fill("Ułamki");
  await page.getByRole("button", { name: "Zapisz lekcję" }).click();
  await expect(page.getByText("Zapisano.", { exact: true })).toBeVisible();

  const anna = page.getByRole("button", { name: /^Przykładowa Anna:/ });
  const jan = page.getByRole("button", { name: /^Testowy Jan:/ });
  await expect(anna).toHaveAttribute("data-attendance", "unmarked");
  for (const status of ["present", "absent", "late", "unmarked", "present"]) {
    await anna.click();
    await expect(anna).toHaveAttribute("data-attendance", status);
    if (status === "late") await expect(anna).toHaveText("S");
  }
  await jan.click();
  await jan.click();
  await expect(jan).toHaveAttribute("data-attendance", "absent");

  await page.getByLabel("Uczeń").selectOption({ label: "1. Przykładowa Anna" });
  await page.getByLabel("Ocena", { exact: true }).selectOption("5");
  await page.getByLabel("Znak").selectOption("+");
  await page.getByLabel("Powód lub rodzaj").fill("kartkówka");
  await page.getByRole("button", { name: "Dodaj ocenę", exact: true }).click();

  await page.getByRole("link", { name: "Wróć do historii" }).click();
  await page.clock.setFixedTime(new Date(2026, 10, 30, 8, 1, 25));
  await page.getByRole("button", { name: "Rozpocznij lekcję" }).click();
  await expect(page.getByRole("heading", { name: /Matematyka.*08:01:25/ })).toBeVisible();
  await expect(jan).toHaveAttribute("data-attendance", "unmarked");
  await page.getByRole("link", { name: "Wróć do historii" }).click();
  await expect(page.getByTestId("subject-lesson-history").getByRole("link")).toHaveCount(2);
  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await page.getByRole("link", { name: "Plastyka", exact: true }).click();
  await page.getByRole("button", { name: "Rozpocznij lekcję" }).click();
  await expect(page.getByRole("heading", { name: /Plastyka.*08:01:25/ })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole("link", { name: "Wróć do historii" }).click();
  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await page.getByRole("link", { name: "Matematyka", exact: true }).click();
  await page.reload();
  await page.getByRole("link", { name: /08:01:05.*Ułamki/ }).click();
  await expect(anna).toHaveAttribute("data-attendance", "present");
  await expect(jan).toHaveAttribute("data-attendance", "absent");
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
