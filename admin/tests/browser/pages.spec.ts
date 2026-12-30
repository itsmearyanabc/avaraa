/** Every page: does it open, fit, read well to a screen reader, and say so when something goes wrong? */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES: [path: string, title: string][] = [
  ["/", "Today"],
  ["/?by=month", "Today"],
  ["/people", "People"],
  ["/people?show=quiet", "People"],
  ["/people/sample-0007", ""],
  ["/places", "Places"],
  ["/businesses", "Businesses"],
  ["/businesses?show=declined", "Businesses"],
  ["/businesses/kadal-homestay", "Kadal Homestay"],
  ["/businesses/laterite-house", "Laterite House"],
  ["/reports", "Reports"],
  ["/reports?show=closed", "Reports"],
  ["/reports/r-1042", "Someone made me feel unsafe"],
  ["/reports/r-1031", "A listing isn't what it said"],
  ["/money", "Money"],
  ["/team", "Team"],
  ["/history", "History"],
  ["/connections", "Connections"],
  ["/nowhere", "No such page"],
  ["/people/nobody", "Nobody here"],
  ["/businesses/nothing", "Not here"],
  ["/reports/nothing", "Not here"],
];

for (const [path, title] of PAGES)
  test(`${path} opens, fits and is readable for everyone`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
    await page.goto(path);
    if (title) await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
    await expect(page).toHaveTitle(/ \| Avara admin$/);
    // An invented number must never look like a real one.
    await expect(page.getByText("These people, businesses and numbers are invented.")).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);

    const full = page.viewportSize()!;
    for (const width of full.width < 600 ? [360, 430] : [768, 1024, 1920]) {
      await page.setViewportSize({ width, height: full.height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} wide`).toBeLessThanOrEqual(
        width,
      );
    }
    expect(problems).toEqual([]);
  });

for (const path of ["/", "/people", "/people/sample-0007", "/places", "/businesses", "/reports", "/team", "/history"])
  test(`${path} says so when the database doesn't answer`, async ({ page }) => {
    await page.goto(`${path}?fail`);
    await expect(page.getByRole("alert").first()).toContainText("didn\u2019t load", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Try again" }).first()).toBeVisible();
    // A failure must never look like an empty list, or like a zero.
    await expect(page.getByText(/^(0|Nobody is waiting|Nothing is waiting)/)).toHaveCount(0);
  });
