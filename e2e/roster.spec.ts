import { expect, test } from "@playwright/test";
import { addClass, addStudent, addSubject, installOffline, switchBuild } from "./helpers";

test("edits and restores students and permanently removes classes offline", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await switchBuild(page, "A");
  await installOffline(page);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "4B" }).click();
  const classUrl = page.url();
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addSubject(page, "Matematyka");
  await expect(page.getByRole("button", { name: "Edytuj Przykładowa Anna" })).toHaveCount(0);

  await context.setOffline(true);
  await page.getByRole("link", { name: "Uczniowie", exact: true }).click();
  await page.getByRole("button", { name: "Edytuj Przykładowa Anna" }).click();
  await page.getByLabel("Imię").fill("Maria");
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("roster")).toContainText("Przykładowa Maria");

  const removeStudent = page.getByRole("button", { name: "Usuń Przykładowa Maria" });
  const dialog = page.getByRole("dialog");
  await removeStudent.click();
  await expect(dialog.getByRole("button", { name: "Anuluj" })).toBeFocused();
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByTestId("roster")).toContainText("Przykładowa Maria");
  await removeStudent.click();
  await dialog.getByRole("button", { name: "Usuń", exact: true }).click();
  await expect(page.getByText("Ta klasa nie ma jeszcze uczniów.")).toBeVisible();

  await page.reload();
  await page.getByText("Archiwum uczniów", { exact: true }).click();
  await page.getByRole("button", { name: "Przywróć Przykładowa Maria" }).click();
  await expect(page.getByTestId("roster")).toContainText("Przykładowa Maria");

  await page.getByRole("link", { name: "Wróć do klasy" }).click();
  await page.getByRole("button", { name: "Usuń klasę" }).click();
  await expect(dialog).toContainText("trwale usunięte");
  await dialog.getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("heading", { name: "Klasa 4B" })).toBeVisible();
  await page.getByRole("button", { name: "Usuń klasę" }).click();
  await dialog.getByRole("button", { name: "Usuń", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Klasy", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "4B" })).toHaveCount(0);
  await page.goto(classUrl);
  await expect(page.getByText("Nie znaleziono klasy.")).toBeVisible();

  await page.getByRole("link", { name: "Klasy", exact: true }).click();
  await expect(page.getByText("Archiwum klas", { exact: true })).toHaveCount(0);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "4B" }).click();
  await expect(page.getByText("Ta klasa nie ma jeszcze uczniów.")).toBeVisible();
  await page.getByRole("link", { name: "Przedmioty klasy" }).click();
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).not.toBeChecked();
});

test("chooses a class name with two grids and suggests an editable register number", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await switchBuild(page, "A");
  await installOffline(page);
  await page.getByRole("button", { name: "Nowa klasa" }).click();
  await page.getByLabel("Nazwa klasy", { exact: true }).fill("Klasa próbna");
  await page.getByRole("button", { name: "Wybierz z siatki" }).click();
  const submit = page.getByRole("button", { name: "Dodaj klasę" });
  await expect(submit).toBeDisabled();
  await page.getByRole("radio", { name: "9", exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(submit).toBeDisabled();
  await page.getByRole("radio", { name: "I", exact: true }).click();
  await expect(submit).toBeEnabled();
  const widths = await page.evaluate(() => [
    document.documentElement.clientWidth,
    document.documentElement.scrollWidth,
  ]);
  expect(widths[0]).toBe(widths[1]);
  await page.getByRole("button", { name: "Wpisz nazwę" }).click();
  await expect(page.getByLabel("Nazwa klasy", { exact: true })).toHaveValue("Klasa próbna");
  await page.getByRole("button", { name: "Wybierz z siatki" }).click();
  await submit.click();

  await page.getByRole("link", { name: "9I", exact: true }).click();
  await addStudent(page, "1", "Pierwsza", "Anna");
  await addStudent(page, "3", "Trzeci", "Jan");
  await page.getByRole("link", { name: "Uczniowie", exact: true }).click();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const number = page.getByLabel("Numer", { exact: true });
  await expect(number).toHaveValue("2");
  await number.fill("4");
  await page.getByLabel("Nazwisko").fill("Testowa");
  await page.getByLabel("Imię").fill("Maria");
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("roster").getByRole("link", { name: "Numer 4 Testowa Maria" })).toBeVisible();
});
