import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}/librus/`, ...devices["Desktop Chrome"] },
  webServer: {
    command: "node e2e/server.mjs",
    url: `http://localhost:${port}/__active`,
    env: { E2E_PORT: String(port) },
    reuseExistingServer: false,
  },
});
