import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Every kind of page once. Slugs stand in for their siblings, which share a template. */
export const ROUTES = [
  "/",
  "/explore",
  "/explore?mood=beach",
  "/explore?view=map",
  "/destinations/goa",
  "/destinations/meghalaya",
  "/plan",
  "/nearby",
  "/date-night",
  "/stays",
  "/stays/coco-and-tide",
  "/events",
  "/events/salt-and-synth",
  "/events/ghazals-by-lamplight",
  "/agencies",
  "/agencies/northbound-co",
  "/saved",
  "/my-trips",
  "/travels",
  "/trips/shared",
  "/bookings",
  "/checkout",
  "/profile",
  "/settings",
  "/settings/account",
  "/settings/privacy",
  "/settings/integrations",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/email-link",
  "/safety",
  "/help",
  "/privacy",
  "/terms",
  "/credits",
  "/this-page-does-not-exist",
];
export const WIDTHS = [360, 390, 430, 768, 1024, 1280, 1440, 1920];

/** Collects anything the browser complains about while a page is open. */
export function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404 (Not Found)")) problems.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("does-not-exist")) problems.push(`${r.status()}: ${r.url()}`);
  });
  return problems;
}

/** Wait until saved state has been read from local storage and the page is interactive. */
export async function ready(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForFunction(() => document.documentElement.classList.contains("js"));
  await page.waitForTimeout(350);
}

export async function noSidewaysScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(scroll, `page is ${scroll}px wide in a ${client}px window`).toBeLessThanOrEqual(client);
}

/** Scroll through the page so lazy images load and anything revealed on scroll is visible. */
export async function readThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(40);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

/** What the app has written to local storage. */
export const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("avara-demo") ?? "{}").state ?? {});

/** Artwork in an inner page's header keeps clear of the words beside it. Pages without such a header pass. */
export async function headerIsClear(page: Page) {
  const covered = await page.evaluate(() => {
    const h1 = document.querySelector("main header.grain h1"),
      head = h1?.closest("header");
    if (!h1 || !head) return [];
    const words = [h1, ...h1.parentElement!.querySelectorAll(":scope > p")].flatMap((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()];
    });
    return [...head.querySelectorAll("[aria-hidden] img, [aria-hidden] figure, svg")]
      .filter((el) => el.getClientRects().length)
      .filter((el) => {
        const a = el.getBoundingClientRect();
        return words.some((w) => a.left < w.right && a.right > w.left && a.top < w.bottom && a.bottom > w.top);
      })
      .map((el) => el.getAttribute("src") ?? el.outerHTML.slice(0, 80));
  });
  expect(covered, "artwork over the header's words").toEqual([]);
}

/** Automated WCAG 2.2 A and AA rules. They catch only part of what matters, so keyboard.spec.ts covers behaviour. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

export async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    violations.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 4)
          .map((n) => `${n.target.join(" ")} ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`)
          .join(" | ")}`,
    ),
  ).toEqual([]);
}
