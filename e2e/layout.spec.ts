import { test, expect } from "@playwright/test";
import { addClass, addStudent, addSubject, switchBuild } from "./helpers";

test("no page scrolls sideways on a very narrow phone", async ({ page }) => {
  await switchBuild(page, "A");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await addClass(page, "1A");
  await page.getByRole("link", { name: "1A" }).click();
  const id = /klasy\/([^/]+)/.exec(page.url())![1];
  await addStudent(page, "1", "Przykładowa", "Anna");
  await addSubject(page, "Matematyka");
  const routes = ["dzien", "oceny", "prace-domowe", "sprawdziany", "uczniowie", "przedmioty", ""];
  for (const route of [
    "#/przedmioty",
    "#/kalendarz",
    "#/ustawienia",
    "#/nowy-rok",
    ...routes.map((r) => `#/klasy/${id}/${r}`),
  ]) {
    await page.goto(`./${route}`);
    await page.waitForTimeout(300);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll, route).toBeLessThanOrEqual(client);
  }
});
