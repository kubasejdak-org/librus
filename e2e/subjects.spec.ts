import { expect, test } from "@playwright/test";
import { addClass, addSubject, installOffline, switchBuild } from "./helpers";

test("manages one subject catalogue and restores saved class selections offline", async ({ page, context }) => {
  await switchBuild(page, "A");
  await installOffline(page);
  await expect(page.getByText("Lista obecności", { exact: true })).toHaveCount(0);
  await addClass(page, "1A");
  await addClass(page, "1B");
  await page.getByRole("link", { name: "1A", exact: true }).click();
  await addSubject(page, "Matematyka");
  await page.getByRole("link", { name: "Przedmioty klasy" }).click();
  const firstClass = page.url();
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).toBeChecked();
  await page.getByRole("link", { name: "Klasy", exact: true }).click();
  await page.getByRole("link", { name: "1B", exact: true }).click();
  await page.getByRole("link", { name: "Przedmioty klasy" }).click();
  const secondClass = page.url();
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).not.toBeChecked();

  await context.setOffline(true);
  await page.getByRole("link", { name: "Przedmioty", exact: true }).click();
  await page.getByRole("button", { name: "Usuń Matematyka" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Usuń", exact: true }).click();
  await expect(page.getByTestId("subject-catalog")).toHaveCount(0);
  await page.goto(firstClass);
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).toHaveCount(0);

  await page.getByRole("link", { name: "Przedmioty", exact: true }).click();
  await page.getByText("Archiwum przedmiotów", { exact: true }).click();
  await page.getByRole("button", { name: "Przywróć Matematyka" }).click();
  await expect(page.getByTestId("subject-catalog")).toContainText("Matematyka");
  await page.goto(firstClass);
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).toBeChecked();
  await page.goto(secondClass);
  await expect(page.getByRole("checkbox", { name: "Matematyka" })).not.toBeChecked();
});
