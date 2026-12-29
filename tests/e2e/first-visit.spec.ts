import { expect, test, type Page } from "@playwright/test";

/** What someone on a slow phone gets before, and just after, the scripts arrive. */

test.describe("before any script runs", () => {
  test.use({ javaScriptEnabled: false });

  for (const [path, text] of [
    ["/", "Life happens"],
    ["/explore", "Goa"],
    ["/events", "Rooftop Ragas"],
    ["/stays", "Coco"],
    ["/agencies", "Northbound"],
    ["/nearby", "Everything that fits"],
    ["/plan", "Hey, I’m Avara"],
    ["/date-night", "Budget for both of you"],
    ["/destinations/goa", "Eat this"],
    ["/sign-in", "Password"],
  ]) {
    test(`${path} already shows its content`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main").getByText(text).first()).toBeVisible();
    });
  }

  for (const [path, box] of [
    ["/", "#plan-box"],
    ["/plan", "#chat-box"],
  ]) {
    test(`a plan can be sent from ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.locator(box).fill("3 days in Goa");
      await page.locator(`form:has(${box}) button[type=submit]`).click();
      await expect(page).toHaveURL(/\/plan\?q=3\+days\+in\+Goa$/);
    });
  }

  test("a password can't be sent through the address bar", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.locator("main form")).toHaveAttribute("method", "post");
    await expect(page.locator("main form button[type=submit]")).toBeDisabled();
  });
});

/** Holds every script back until the returned function is called. */
async function holdScripts(page: Page) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

for (const [path, box] of [
  ["/", "#plan-box"],
  ["/plan", "#chat-box"],
  ["/explore", "#explore-q"],
  ["/stays", "#stay-q"],
]) {
  test(`${path} keeps what was typed while scripts were loading`, async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto(path, { waitUntil: "commit" });
    await page.locator(box).fill("goa");
    release();
    await page.waitForLoadState("networkidle");
    await expect(page.locator(box)).toHaveValue("goa");
    if (path === "/explore" || path === "/stays") await expect(page).toHaveURL(/\?q=goa$/);
  });
}

for (const [path, box] of [
  ["/explore", "#explore-q"],
  ["/stays", "#stay-q"],
]) {
  test(`typing quickly on ${path} keeps every letter`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const chrome = await page.context().newCDPSession(page);
    await chrome.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    await page.locator(box).click();
    await page.keyboard.type("waterfall in the hills", { delay: 30 });
    await expect(page.locator(box)).toHaveValue("waterfall in the hills");
    await expect(page).toHaveURL(/\?q=waterfall\+in\+the\+hills$/);
    // Nothing lands late and rewrites it.
    await page.waitForTimeout(600);
    await expect(page.locator(box)).toHaveValue("waterfall in the hills");
  });
}

test("the back button brings the last filters back", async ({ page }) => {
  await page.goto("/explore?mood=beach");
  await expect(page.locator("main").getByRole("button", { name: "Beach, please" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("main").getByRole("link", { name: "Goa" }).first().click();
  await expect(page).toHaveURL(/\/destinations\/goa$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?mood=beach$/);
  await expect(page.locator("main").getByRole("button", { name: "Beach, please" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
