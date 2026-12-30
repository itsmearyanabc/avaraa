import { expect, test } from "@playwright/test";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { ready } from "./helpers";

test("the header shows when you are on the sign-in page", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const button = page.locator("header").getByRole("link", { name: "Sign in" }).first();
  await expect(button).toBeVisible();
  await expect(button).not.toHaveAttribute("aria-current", "page");
  await button.click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(button).toHaveAttribute("aria-current", "page");
});

test("Google is offered on both forms, and says so while it isn't connected", async ({ page }) => {
  for (const [route, label] of [
    ["/sign-in", "Sign in with Google"],
    ["/sign-up", "Sign up with Google"],
  ]) {
    await page.goto(route);
    await ready(page);
    const google = page.getByRole("button", { name: label });
    await expect(google).toBeVisible();
    if (HAS_ACCOUNTS) continue;
    await expect(page.getByText("Google isn’t switched on yet")).toBeVisible();
    await google.click();
    await expect(page.getByRole("alert").filter({ hasText: "isn't switched on yet" })).toBeVisible();
  }
});

test("the belt of ideas moves, stops under the pointer, and every idea can be reached", async ({ page, isMobile }) => {
  await page.goto("/");
  await ready(page);
  const belt = page.locator(".belt"),
    run = page.locator(".belt-run"),
    at = () => run.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
  const first = await at();
  await expect.poll(at).toBeLessThan(first);
  await expect(page.getByRole("list", { name: "Ideas to start with" }).getByRole("link")).toHaveCount(6);
  if (isMobile) return;
  await belt.hover();
  const held = await at();
  await page.waitForTimeout(400);
  expect(await at()).toBe(held);
  await belt.getByRole("link", { name: "Something near me" }).first().focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(belt.getByRole("link", { name: "Something near me" }).first()).toBeInViewport({ ratio: 0.9 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/nearby$/);
});

test.describe("less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the ideas become a row to scroll by hand", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const belt = page.locator(".belt");
    expect(await belt.evaluate((e) => [getComputedStyle(e).overflowX, e.querySelectorAll("a").length])).toEqual([
      "auto",
      12,
    ]);
    await belt.getByRole("link", { name: "Something near me" }).first().click();
    await expect(page).toHaveURL(/\/nearby$/);
  });
});
