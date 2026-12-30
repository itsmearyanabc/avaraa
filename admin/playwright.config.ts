import { defineConfig, devices } from "@playwright/test";

const at = (port: number) => `http://localhost:${port}`,
  desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  serve = (command: string, port: number) => ({ command, url: at(port), reuseExistingServer: true }),
  built = "node_modules/.cache/avara-emulator";

/**
 * phone and desktop use the invented data. "database" signs in for real against the copy of Firebase on this
 * computer, with the built code and the published headers. It only works inside `npm run test:database`, which
 * starts that copy first.
 */
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  timeout: 45_000,
  expect: { timeout: 8_000 },
  use: { trace: "retain-on-failure", reducedMotion: "reduce", timezoneId: "Asia/Kolkata", locale: "en-IN" },
  projects: [
    {
      name: "phone",
      testDir: "tests/browser",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, baseURL: at(3300) },
    },
    { name: "desktop", testDir: "tests/browser", use: { ...desktop, baseURL: at(3300) } },
    { name: "database", testDir: "tests/database", fullyParallel: false, use: { ...desktop, baseURL: at(3301) } },
  ],
  webServer: process.env.FIRESTORE_EMULATOR_HOST
    ? serve(
        `npx vite build --mode emulator --outDir ${built} && npx vite preview --mode emulator --outDir ${built} --port 3301`,
        3301,
      )
    : serve("npx vite --mode sample --port 3300", 3300),
});
