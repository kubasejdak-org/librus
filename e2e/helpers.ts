import { expect, type Page } from "@playwright/test";

const server = `http://localhost:${process.env.E2E_PORT ?? 4173}`;

export async function switchBuild(page: Page, to: "A" | "B") {
  await page.request.get(`${server}/__switch?to=${to}`);
}

// Waits for the service worker to be active, then reloads so the page is controlled and works offline.
export async function installOffline(page: Page) {
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
}

export async function addClass(page: Page, name: string) {
  await page.getByRole("button", { name: "Nowa klasa" }).click();
  await page.getByLabel("Nazwa klasy").fill(name);
  await page.getByRole("button", { name: "Dodaj klasę" }).click();
  await expect(page.getByTestId("class-list")).toContainText(name);
}

export async function addStudent(page: Page, number: string, lastName: string, firstName: string) {
  await page.getByRole("link", { name: "Uczniowie", exact: true }).click();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByLabel("Numer").fill(number);
  await page.getByLabel("Nazwisko").fill(lastName);
  await page.getByLabel("Imię").fill(firstName);
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("roster")).toContainText(lastName);
  await page.getByRole("link", { name: "Wróć do klasy" }).click();
}

export async function addSubject(page: Page, name: string) {
  const classUrl = page.url();
  await page.getByRole("navigation", { name: "Menu główne" }).getByRole("link", { name: "Przedmioty" }).click();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByLabel("Nazwa przedmiotu", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByTestId("subject-catalog")).toContainText(name);
  await page.goto(classUrl);
  await page.getByRole("link", { name: "Przedmioty klasy", exact: true }).click();
  const subject = page.getByRole("checkbox", { name, exact: true });
  await subject.click();
  await expect(subject).toBeChecked();
  await page.getByRole("link", { name: "Wróć do klasy" }).click();
}
