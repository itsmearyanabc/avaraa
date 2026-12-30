import { defineConfig, devices } from "@playwright/test";

/**
 * Tests run against a production build. Run `npm run build` first, then `npm test`.
 * For the static version, run `npm run build:static` and then `NEXT_PUBLIC_STATIC=1 npm test`.
 *
 * Accounts are tested against Firebase's emulators, which run on this computer and never reach the real project. Set
 * NEXT_PUBLIC_FIREBASE_EMULATOR=1 for the build and for the tests. ACCOUNTS.md has the details.
 */
const port = Number(process.env.PORT ?? 3100);
const server = process.env.NEXT_PUBLIC_STATIC === "1" ? "start:static" : "start";
const accounts = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  phone = devices["Pixel 7"];

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 6,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", locale: "en-IN", timezoneId: "Asia/Kolkata" },
  webServer: [
    {
      command: `npm run ${server} -- --port ${port}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    ...(accounts
      ? [
          {
            command: "npm run emulators",
            url: "http://127.0.0.1:8080",
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
            // The database is a program of its own, and stops only when the emulators are asked nicely.
            gracefulShutdown: { signal: "SIGTERM" as const, timeout: 15_000 },
          },
        ]
      : []),
  ],
  projects: [
    { name: "desktop", testDir: "./tests/e2e", use: desktop },
    { name: "phone", testDir: "./tests/e2e", use: phone },
    { name: "unit", testDir: "./tests/unit" },
    ...(accounts
      ? [
          { name: "rules", testDir: "./tests/accounts", testMatch: "rules.spec.ts" },
          { name: "accounts", testDir: "./tests/accounts", testIgnore: "rules.spec.ts", use: desktop },
          // The two-browser tests bring a phone of their own.
          {
            name: "accounts-phone",
            testDir: "./tests/accounts",
            testIgnore: /(rules|two-browsers)\.spec\.ts/,
            use: phone,
          },
        ]
      : []),
  ],
});
