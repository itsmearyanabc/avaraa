import { expect, test, type Page } from "@playwright/test";
import { USED_ROUTES, useUsedBrowser } from "./fixture";
import { headerIsClear, noSidewaysScroll, readThrough, ready, ROUTES, watch, WIDTHS } from "./helpers";

async function opensCleanly(page: Page, route: string) {
  const problems = watch(page),
    response = await page.goto(route);
  expect(response?.status()).toBe(route.includes("does-not-exist") ? 404 : 200);
  await ready(page);
  await expect(page.locator("h1:visible")).toHaveCount(1);
  await expect(page).toHaveTitle(/Avara/);
  await readThrough(page);
  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((i) => i.complete && i.naturalWidth === 0 && i.getClientRects().length)
      .map((i) => i.currentSrc || i.src),
  );
  expect(broken).toEqual([]);
  expect(problems).toEqual([]);
}
async function fits(page: Page, route: string) {
  await page.goto(route);
  await ready(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);
    await test.step(`${width}px`, async () => {
      await noSidewaysScroll(page);
      await headerIsClear(page);
    });
  }
}

test.describe("opens cleanly", () => {
  for (const route of ROUTES) test(route, ({ page }) => opensCleanly(page, route));
  for (const route of USED_ROUTES)
    test(`${route} in a used browser`, async ({ page }) => {
      await useUsedBrowser(page);
      await opensCleanly(page, route);
    });
});

test.describe("fits from 360 to 1920", () => {
  test.skip(({ isMobile }) => isMobile, "Widths are set by the test itself");
  for (const route of ROUTES) test(route, ({ page }) => fits(page, route));
  for (const route of USED_ROUTES)
    test(`${route} in a used browser`, async ({ page }) => {
      await useUsedBrowser(page);
      await fits(page, route);
    });
});
