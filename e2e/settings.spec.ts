import { expect, test } from "@playwright/test";
import { addClass, installOffline, switchBuild } from "./helpers";

test("applies the selected accent across the app and persists it offline", async ({ page, context }) => {
  await switchBuild(page, "A");
  await installOffline(page);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await page.getByLabel("Ciemniejszy kolor", { exact: true }).fill("#14213d");
  await page.getByLabel("Jaśniejszy kolor", { exact: true }).fill("#c0e0fc");
  await page.getByRole("button", { name: "Zapisz kolory motywu" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Zapisano." })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel("Ciemniejszy kolor", { exact: true })).toHaveValue("#14213d");
  await expect(page.getByLabel("Jaśniejszy kolor", { exact: true })).toHaveValue("#c0e0fc");
  await expect(page.getByText("#c0e0fc", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Klasy", exact: true }).click();
  await page.getByRole("link", { name: "4B" }).click();
  const tile = page.getByRole("link", { name: "Uczniowie", exact: true });
  await expect(tile).toHaveCSS("background-color", "rgb(20, 33, 61)");
  await expect(tile).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.getByRole("link", { name: "Oceny", exact: true })).toHaveCSS(
    "background-color",
    "rgb(192, 224, 252)",
  );
  await page.getByRole("link", { name: "Kalendarz" }).click();
  await expect(page.locator('button[aria-pressed="true"]')).toHaveCSS("background-color", "rgb(20, 33, 61)");
});

test("requires explicit confirmation and the parent PIN to reset offline", async ({ page, context }) => {
  await switchBuild(page, "A");
  await installOffline(page);
  await addClass(page, "4B");
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await expect(page.getByRole("button", { name: "Usuń wszystkie dane" })).toBeDisabled();
  await page.getByLabel("Ciemniejszy kolor", { exact: true }).fill("#14213d");
  await page.getByRole("button", { name: "Zapisz kolory motywu" }).click();
  await page.getByLabel("PIN (4 cyfry)").fill("1234");
  await page.getByRole("button", { name: "Ustaw PIN" }).click();
  await page.getByRole("button", { name: "PIN rodzica", exact: true }).click();
  await page.getByLabel("PIN (4 cyfry)").fill("9876");
  await page.getByRole("button", { name: "Ustaw PIN" }).click();

  await context.setOffline(true);
  const start = page.getByRole("button", { name: "Usuń wszystkie dane" });
  await start.click();
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();
  await start.click();
  await page.getByLabel("PIN rodzica", { exact: true }).fill("1234");
  await page.getByRole("button", { name: "Usuń bezpowrotnie" }).click();
  await expect(page.getByRole("alert")).toHaveText("Nieprawidłowy PIN.");
  await page.getByLabel("PIN rodzica", { exact: true }).fill("9876");
  await page.getByRole("button", { name: "Usuń bezpowrotnie" }).click();

  await expect(page.getByText("Nie ma jeszcze żadnych klas.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Klasy", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Ustawienia" }).click();
  await expect(page.getByLabel("Ciemniejszy kolor", { exact: true })).toHaveValue("#91d58b");
  await expect(start).toBeDisabled();
});
