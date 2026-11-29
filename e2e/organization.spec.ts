import { expect, test } from "@playwright/test";
import { addClass, addStudent, installOffline, switchBuild } from "./helpers";

test.beforeEach(async ({ page }) => {
  await switchBuild(page, "A");
});

test("organizes homework, a test, the calendar and prepares parent messages", async ({ page, context }) => {
  await installOffline(page);
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addStudent(page, "2", "Testowy", "Jan");
  await addStudent(page, "3", "Fikcyjna", "Ewa");
  await page.getByLabel("Nazwa przedmiotu", { exact: true }).fill("Matematyka");
  await page.getByRole("button", { name: "Dodaj przedmiot" }).click();
  await expect(page.getByTestId("subject-list")).toContainText("Matematyka");

  await page.getByRole("link", { name: "Prace domowe" }).click();
  await page.getByLabel("Przedmiot", { exact: true }).selectOption({ label: "Matematyka" });
  await page.getByLabel("Opis pracy domowej").fill("Zadanie 5 ze strony 12");
  await page.getByLabel("Termin").fill("2030-01-09");
  await page.getByLabel("Powiadom rodziców").check();
  await page.getByRole("button", { name: "Dodaj pracę domową" }).click();
  await expect(page.getByTestId("homework-list")).toContainText("Zadanie 5 ze strony 12");
  await expect(page.getByTestId("homework-list")).toContainText("Zrobiło: 0 z 3");
  await page.getByRole("button", { name: "Uczniowie" }).click();
  await page.getByLabel("Przykładowa Anna – Zrobione").click();
  await expect(page.getByTestId("homework-list")).toContainText("Zrobiło: 1 z 3");

  await page.getByRole("link", { name: "Wróć do klasy" }).click();
  await page.getByRole("link", { name: "Sprawdziany" }).click();
  await page.getByLabel("Przedmiot", { exact: true }).selectOption({ label: "Matematyka" });
  await page.getByLabel("Termin").fill("2030-01-10");
  await page.getByLabel("Zakres materiału").fill("Ułamki");
  await page.getByRole("button", { name: "Zapowiedz" }).click();
  await expect(page.getByTestId("assessment-list")).toContainText("Sprawdzian: Matematyka");

  await page.goto("./#/kalendarz");
  await page.getByLabel("Rok").fill("2030");
  await page.getByLabel("Miesiąc").selectOption({ label: "styczeń" });
  await page.getByRole("button", { name: /10 stycznia 2030/ }).click();
  await expect(page.getByTestId("day-entries")).toContainText("Sprawdzian: 1A, Matematyka – Ułamki");
  await page.getByLabel("Nazwa wydarzenia").fill("Wycieczka do muzeum");
  await page.getByRole("button", { name: "Dodaj wydarzenie" }).click();
  await expect(page.getByTestId("day-entries")).toContainText("Wycieczka do muzeum");
  await expect(page.getByRole("button", { name: /10 stycznia 2030, wpisy: 2/ })).toBeVisible();

  await page.goto("./#/ustawienia/kontakty");
  for (const email of ["rodzic@przyklad.pl", "drugi@przyklad.pl"]) {
    await page.getByLabel("Adres e-mail").fill(email);
    await page.getByRole("button", { name: "Dodaj adres" }).click();
    await expect(page.getByTestId("contact-list")).toContainText(email);
  }
  await page.getByRole("group", { name: "Przykładowa Anna" }).getByLabel("rodzic@przyklad.pl").click();
  await page.getByRole("group", { name: "Testowy Jan" }).getByLabel("drugi@przyklad.pl").click();
  await page.getByLabel("Adres e-mail").fill("zly-adres");
  await page.getByRole("button", { name: "Dodaj adres" }).click();
  await expect(page.getByRole("alert")).toContainText("poprawny adres");

  await page.goto("./#/");
  await page.getByRole("link", { name: "1A" }).click();
  await page.getByRole("link", { name: "Wiadomość do rodziców" }).click();
  await page.getByLabel("Rodzaj wiadomości").selectOption({ label: "Praca domowa" });
  await page.getByLabel("Wybrani uczniowie").check();
  await page.getByLabel("Przykładowa Anna").check();
  await page.getByRole("button", { name: "Podgląd" }).click();
  await expect(page.getByTestId("preview-to")).toHaveText("rodzic@przyklad.pl");
  await expect(page.getByText("Zadanie 5 ze strony 12")).toBeVisible();
  await page.getByRole("button", { name: "Wróć do edycji" }).click();

  await page.getByLabel("Cała klasa").check();
  await page.getByLabel("Temat").fill("Moja wersja tematu");
  await page.getByRole("button", { name: "Podgląd" }).click();
  await expect(page.getByTestId("preview-bcc")).toHaveText("rodzic@przyklad.pl, drugi@przyklad.pl");
  await expect(page.getByTestId("skipped")).toContainText("Fikcyjna Ewa");

  const link = page.getByRole("link", { name: "Otwórz program pocztowy" });
  await expect(link).toHaveAttribute("href", /^mailto:\?bcc=rodzic%40przyklad\.pl,drugi%40przyklad\.pl&subject=/);
  await link.evaluate((element) => element.addEventListener("click", (event) => event.preventDefault()));
  await link.click();
  await page.getByRole("button", { name: "Wróć do edycji" }).click();
  await expect(page.getByTestId("message-history")).toContainText("Moja wersja tematu (przygotowano, 2 odbiorców)");

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("message-history")).toContainText("Moja wersja tematu");
});
