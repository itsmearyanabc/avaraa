import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { tripHref } from "@/lib/site";
import { USED_ROUTES, useUsedBrowser } from "./fixture";
import { readThrough, ready, ROUTES } from "./helpers";

/** Automated WCAG 2.2 A and AA rules. They catch only part of what matters, so keyboard.spec.ts covers behaviour. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

export async function check(page: Page) {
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
async function audit(page: Page, route: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(route);
  await ready(page);
  await readThrough(page);
  await page.waitForTimeout(400);
  await check(page);
}

for (const route of ROUTES) test(route, ({ page }) => audit(page, route));
for (const route of USED_ROUTES)
  test(`${route} in a used browser`, async ({ page }) => {
    await useUsedBrowser(page);
    await audit(page, route);
  });

test.describe("open dialogs", () => {
  const open: [string, string, (page: Page) => Promise<void>][] = [
    ["trip details", "/", (p) => p.getByRole("button", { name: "Add details" }).click()],
    ["add to a day", "/plan", (p) => p.getByRole("button", { name: "Add something" }).first().click()],
    ["swap a place", "/plan", (p) => p.getByRole("button", { name: /Swap/ }).first().click()],
    ["share", tripHref("trip-goa"), (p) => p.getByRole("button", { name: "Share" }).click()],
    [
      "ask for quotations",
      "/agencies/northbound-co",
      (p) =>
        p
          .getByRole("button", { name: /Ask|quotation/i })
          .first()
          .click(),
    ],
  ];
  for (const [name, route, act] of open)
    test(name, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await useUsedBrowser(page);
      await page.goto(route);
      await ready(page);
      const itinerary = page.getByRole("button", { name: /^Itinerary/ });
      if (route === "/plan" && (await itinerary.isVisible())) await itinerary.click();
      await act(page);
      await expect(page.locator("dialog[open]")).toBeVisible();
      await page.waitForTimeout(450);
      await check(page);
    });
});
