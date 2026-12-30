import { expect, test } from "@playwright/test";
import { APP_LINKS } from "@/lib/app-links";
import { ready } from "./helpers";

const STORES = [
  { key: "android", name: "Google Play", host: "play.google.com" },
  { key: "ios", name: "App Store", host: "apps.apple.com" },
] as const;

/** Reads the same settings as the page, so it keeps checking the right thing on the day the apps come out. */
test("a store ticket is a download only when there is something to download", async ({ page }) => {
  await page.goto("/#app");
  await ready(page);
  const tickets = page.getByRole("list", { name: "Where to get the app" }).getByRole("listitem");
  await expect(tickets).toHaveCount(STORES.length);
  for (const { key, name, host } of STORES) {
    const ticket = tickets.filter({ hasText: name }),
      href = APP_LINKS[key];
    if (href) {
      expect(new URL(href).host).toBe(host);
      await expect(ticket.getByRole("link")).toHaveAttribute("href", href);
    } else {
      await expect(ticket).toContainText("Coming");
      await expect(ticket.getByRole("link")).toHaveCount(0);
    }
  }
  // Nowhere else on the page may point at an app that isn't there.
  const elsewhere = await page
    .locator("a[href*='play.google.com'], a[href*='apps.apple.com'], a[href*='itunes.apple.com']")
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
  for (const href of elsewhere) expect(Object.values(APP_LINKS)).toContain(href);
});

test("the footer leads to the app from any page", async ({ page }) => {
  await page.goto("/help");
  await ready(page);
  await page.getByRole("contentinfo").getByRole("link", { name: "Get the app" }).click();
  await expect(page.getByRole("heading", { name: "Made for airplane mode." })).toBeInViewport();
});

const BOTH_OUT = Boolean(APP_LINKS.android && APP_LINKS.ios);

test("the button for the home screen opens the browser's own window, once", async ({ page }) => {
  test.skip(BOTH_OUT, "Nobody has to wait any more, so the offer is gone");
  await page.goto("/");
  await ready(page);
  const button = page.getByRole("button", { name: "Add Avara to my home screen" });
  // Until the browser offers it, there are two lines on how to do it by hand.
  await expect(button).toHaveCount(0);
  await expect(page.getByText("tap Share, then Add to Home Screen")).toBeAttached();
  await page.evaluate(() => {
    const offer = new Event("beforeinstallprompt", { cancelable: true });
    (window as unknown as { asked: number }).asked = 0;
    Object.assign(offer, { prompt: async () => void (window as unknown as { asked: number }).asked++ });
    window.dispatchEvent(offer);
  });
  await button.click();
  await expect(button).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1);
});

test("someone who opened it from their home screen isn't told how to put it there", async ({ page }) => {
  // Chrome can't pretend this for a test, so the page is given the answer it would get.
  await page.addInitScript(() => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (query) => ask(query.includes("display-mode: standalone") ? "all" : query);
  });
  await page.goto("/#app");
  await ready(page);
  await expect(page.getByRole("heading", { name: "Made for airplane mode." })).toBeVisible();
  await expect(page.getByText("fits on your home screen")).toHaveCount(0);
});

test("the website really can be put on a home screen", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator("link[rel=manifest]").getAttribute("href"),
    at = new URL(href!, page.url()),
    manifest = await (await request.get(at.href)).json();
  expect(manifest.display).toBe("standalone");
  expect((await request.get(new URL(manifest.start_url, at).href)).ok()).toBe(true);
  for (const size of ["192x192", "512x512"]) {
    const icon = manifest.icons.find((i: { sizes: string }) => i.sizes === size);
    expect((await request.get(new URL(icon.src, at).href)).ok(), size).toBe(true);
  }
  await expect(page.locator("link[rel=apple-touch-icon]").first()).toBeAttached();
});
