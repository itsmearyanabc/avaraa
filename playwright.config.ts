import { defineConfig, devices } from "@playwright/test";

/**
 * Tests run against a production build. Run `npm run build` first, then `npm test`.
 * For the static version, run `npm run build:static` and then `NEXT_PUBLIC_STATIC=1 npm test`.
 */
const port = Number(process.env.PORT ?? 3100);
const server = process.env.NEXT_PUBLIC_STATIC === "1" ? "start:static" : "start";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 6,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", locale: "en-IN", timezoneId: "Asia/Kolkata" },
  webServer: {
    command: `npm run ${server} -- --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
