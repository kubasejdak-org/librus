import { expect, type Page } from "@playwright/test";

const server = "http://localhost:4173";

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
  await page.getByLabel("Nazwa klasy").fill(name);
  await page.getByRole("button", { name: "Dodaj klasę" }).click();
  await expect(page.getByTestId("class-list")).toContainText(name);
}

export async function addStudent(page: Page, number: string, lastName: string, firstName: string) {
  await page.getByLabel("Numer").fill(number);
  await page.getByLabel("Nazwisko").fill(lastName);
  await page.getByLabel("Imię").fill(firstName);
  await page.getByRole("button", { name: "Dodaj ucznia" }).click();
  await expect(page.getByTestId("roster")).toContainText(lastName);
}
