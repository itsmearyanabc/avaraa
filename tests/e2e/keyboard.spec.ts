import { expect, test } from "@playwright/test";
import { useUsedBrowser } from "./fixture";
import { ready, stored } from "./helpers";

test("the first tab stop skips to the content", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto("/explore");
  await ready(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("the phone menu holds focus, closes on Escape and gives focus back", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  await ready(page);
  const open = page.getByRole("button", { name: "Open menu" });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog[open]")).toBeVisible();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () =>
          !document.activeElement ||
          document.activeElement === document.body ||
          !!document.activeElement.closest("dialog[open]"),
      ),
    ).toBeTruthy();
  }
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await page.locator("dialog[open]").getByRole("link", { name: "Explore" }).click();
  await expect(page).toHaveURL(/\/explore$/);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("a trip can be planned without a mouse", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto("/");
  await ready(page);
  const box = page.getByLabel("Tell Avara what you feel like doing");
  for (let i = 0; i < 20 && !(await box.evaluate((e) => e === document.activeElement)); i++)
    await page.keyboard.press("Tab");
  await expect(box).toBeFocused();
  await page.keyboard.type("3 days in Coorg");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole("heading", { name: "3 days in Coorg" })).toBeVisible({ timeout: 20_000 });
});

test("reordering by keyboard keeps focus on the thing that moved", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await useUsedBrowser(page);
  await page.goto("/plan");
  await ready(page);
  const names = () => page.locator("section[aria-labelledby^=day-] h4").allTextContents(),
    before = await names();
  await page.getByRole("button", { name: `Change ${before[0]}` }).focus();
  await page.keyboard.press("Enter");
  const later = page.getByRole("button", { name: "Later", exact: true });
  await later.focus();
  await page.keyboard.press("Enter");
  await expect.poll(names).not.toEqual(before);
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBeTruthy();
  expect(
    (await stored(page)).trips
      .find((t: { id: string }) => t.id === "trip-goa")
      .days.flatMap((d: { items: { title: string }[] }) => d.items.map((i) => i.title)),
  ).toContain(before[0]);
});

test("arrow keys move between tabs", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/my-trips");
  await ready(page);
  const tabs = page.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  for (const route of ["/", "/date-night", "/plan", "/events", "/sign-in", "/this-page-does-not-exist"]) {
    test(`${route} holds still`, async ({ page }) => {
      await page.goto(route);
      await ready(page);
      await page.waitForTimeout(600);
      const moving = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && (a.effect?.getComputedTiming().duration as number) > 20)
          .map((a) => (a as CSSAnimation).animationName ?? a.constructor.name),
      );
      expect(moving).toEqual([]);
      await expect(page.locator("h1")).toBeVisible();
    });
  }
  test("the homepage shows everything without scrolling effects", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll("main *")]
        .filter(
          (e) =>
            getComputedStyle(e).opacity === "0" &&
            e.textContent?.trim() &&
            !(e as HTMLElement).closest("[aria-hidden]"),
        )
        .map((e) => e.className),
    );
    expect(hidden).toEqual([]);
  });
});

test("scenes stop animating when they scroll out of view", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.waitForTimeout(500);
  await page.evaluate(() =>
    window.scrollTo({
      top: document.querySelector("section[aria-labelledby=weekend-title]")!.getBoundingClientRect().top,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(700);
  const live = await page.locator("section[aria-labelledby=hero-title] .scene[data-live=true]").count();
  expect(live).toBe(0);
});

test("moving artwork can be paused, and stays paused", async ({ page }) => {
  const moving = () =>
    page.evaluate(() =>
      document.getAnimations().some((a) => {
        const { effect, playState } = a;
        return playState === "running" && effect?.getComputedTiming().iterations === Infinity;
      }),
    );
  await page.goto("/");
  await ready(page);
  await expect.poll(moving).toBe(true);
  const pause = page.getByRole("button", { name: "Pause moving artwork" });
  await pause.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Play moving artwork" })).toBeFocused();
  await expect.poll(moving).toBe(false);

  // Also after coming back, and with the examples in the planning box, which change by themselves.
  await page.goto("/");
  await ready(page);
  await expect.poll(moving).toBe(false);
  const box = page.getByLabel("Tell Avara what you feel like doing"),
    example = await box.getAttribute("placeholder");
  await page.waitForTimeout(4200);
  await expect(box).toHaveAttribute("placeholder", example ?? "");

  await page.goto("/settings");
  await ready(page);
  await page.getByLabel(/Moving artwork/).check();
  await page.goto("/");
  await ready(page);
  await expect.poll(moving).toBe(true);
});
