import { expect, test } from "@playwright/test";
import { useUsedBrowser } from "./fixture";
import { ready, stored } from "./helpers";

test("explore searches, filters, sorts and remembers it all in the address", async ({ page, isMobile }) => {
  await page.goto("/explore");
  await ready(page);
  const cards = page.locator("main li article"),
    count = page.locator("main p strong.num").first();
  const all = await cards.count();
  expect(all).toBeGreaterThanOrEqual(12);

  await page.getByLabel("Search places").fill("waterfall");
  await expect.poll(() => cards.count()).toBeLessThan(all);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect.poll(() => cards.count()).toBe(all);

  await page.getByRole("button", { name: "Beach, please" }).click();
  await expect(page).toHaveURL(/mood=beach/);
  await expect(page.getByText(/places? for /)).toBeVisible();
  await expect.poll(() => cards.count()).toBeLessThan(all);
  const beaches = await cards.count();

  if (isMobile) {
    await page.getByRole("button", { name: /^Filters/ }).click();
    await page.locator("dialog[open]").getByText("Under ₹4,000").click();
    await page.locator("dialog[open]").getByRole("button", { name: /^Show/ }).click();
  } else await page.getByLabel("Budget per person, before travel").selectOption("4000");
  await expect(page).toHaveURL(/budget=4000/);
  await expect.poll(() => cards.count()).toBeLessThan(beaches);
  await expect(count).toHaveText(new RegExp(`^${await cards.count()} place`));

  await page.reload();
  await ready(page);
  await expect(page.getByRole("button", { name: "Beach, please" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect.poll(() => cards.count()).toBe(all);

  await page.getByLabel("Sort").selectOption("name");
  await expect
    .poll(async () => {
      const names = await cards.locator("h2").allTextContents();
      return names.join() === [...names].sort((a, b) => a.localeCompare(b)).join();
    })
    .toBeTruthy();
});

test("a search with no match offers a way out", async ({ page }) => {
  await page.goto("/explore?q=antarctica");
  await ready(page);
  await expect(page.getByRole("heading", { name: "Even our compass shrugged" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ask Avara instead" })).toHaveAttribute("href", "/plan?q=antarctica");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("main li article").first()).toBeVisible();
});

test("map pins select a place", async ({ page, isMobile }) => {
  await page.goto("/explore?view=map");
  await ready(page);
  const pin = page.getByRole("button", { name: "Meghalaya", exact: true });
  await pin.click();
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  if (isMobile)
    await expect(page.locator("article").filter({ hasText: "Meghalaya" }).first()).toBeInViewport({ ratio: 0.9 });
});

test("moods on the homepage open explore already filtered", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page
    .locator("section[aria-labelledby=mood-title], section")
    .filter({ has: page.getByRole("heading", { name: /calling you/ }) })
    .getByRole("link", { name: /Mountain therapy/ })
    .click();
  await expect(page).toHaveURL(/\/explore\?mood=mountain/);
  await expect(page.getByRole("button", { name: "Mountain therapy" })).toHaveAttribute("aria-pressed", "true");
});

test("the starting city changes weekend trips on the homepage", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const section = page.locator("section[aria-labelledby=weekend-title]"),
    pass = section.locator("article h3").first(),
    before = await pass.textContent();
  await section.getByRole("combobox").selectOption("mumbai");
  await expect(pass).not.toHaveText(before!);
  await expect(pass).toContainText("Mumbai");
  expect((await stored(page)).prefs.homeCity).toBe("mumbai");
});

test("places can be saved, sorted into a collection and planned", async ({ page }) => {
  await page.goto("/explore");
  await ready(page);
  await page
    .getByRole("button", { name: /^Save Goa/ })
    .first()
    .click();
  await expect(page.getByRole("link", { name: "Saved places, 1" })).toBeVisible();
  await page.goto("/saved");
  await ready(page);
  await page.getByRole("button", { name: "New collection" }).click();
  await page.locator("dialog[open]").getByRole("button", { name: "Make it" }).click();
  await expect(page.locator("dialog[open]").getByRole("alert")).toHaveText("Give it a name");
  await page.locator("dialog[open]").getByLabel("Name").fill("After appraisal");
  await page.locator("dialog[open]").getByRole("button", { name: "Make it" }).click();
  await expect(page.getByRole("heading", { name: "After appraisal" })).toBeVisible();
  await page.getByRole("button", { name: /^Everything/ }).click();
  await page.getByRole("combobox", { name: /Goa/ }).selectOption({ label: "After appraisal" });
  await page.getByRole("button", { name: /^After appraisal/ }).click();
  await page.reload();
  await ready(page);
  await expect(page.getByRole("link", { name: "Plan Goa" })).toBeVisible();
  expect((await stored(page)).saved[0].collection).toBe("After appraisal");
});

test("deleting a collection keeps what was in it", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/saved?in=Someday");
  await ready(page);
  await page.getByRole("button", { name: "Delete the collection Someday" }).click();
  expect((await stored(page)).saved).toHaveLength(4);
  expect((await stored(page)).collections).not.toContain("Someday");
  await page.getByRole("button", { name: "Undo" }).click();
  expect((await stored(page)).saved.find((s: { ref: string }) => s.ref === "ladakh").collection).toBe("Someday");
});

test("nearby answers to time and money", async ({ page }) => {
  await page.goto("/nearby");
  await ready(page);
  const ideas = page.locator("main li h4"),
    before = await ideas.count();
  expect(before).toBeGreaterThan(3);
  await page.getByText("Under ₹500", { exact: true }).click();
  await page.getByText("Two hours", { exact: true }).click();
  await expect(page).toHaveURL(/spend=500/);
  await expect(page).toHaveURL(/time=2/);
  await expect.poll(() => ideas.count()).toBeLessThan(before);
  await page.getByRole("button", { name: "Keep this plan" }).click();
  const [outing] = (await stored(page)).outings;
  expect(outing.total).toBeLessThanOrEqual(500);
  await page.goto("/my-trips?tab=saved");
  await ready(page);
  await expect(page.getByRole("heading", { name: outing.title })).toBeVisible();
});

test("a date can be planned, adjusted and kept", async ({ page }) => {
  await page.goto("/date-night?budget=2000");
  await ready(page);
  await page.getByRole("button", { name: "Plan the evening" }).click();
  const steps = page.locator("main article ol h3");
  await expect(steps).toHaveCount(3);
  const before = await steps.allTextContents();
  await page
    .getByRole("button", { name: /^Something else instead of/ })
    .nth(1)
    .click();
  await expect.poll(() => steps.allTextContents()).not.toEqual(before);
  const after = await steps.allTextContents();
  expect(after[0]).toBe(before[0]);
  expect(after[2]).toBe(before[2]);
  await page.getByRole("button", { name: "Keep it" }).click();
  const [date] = (await stored(page)).outings;
  expect(date.kind).toBe("date");
  expect(date.total).toBeLessThanOrEqual(2000);
});

test("a vegetarian profile gets vegetarian dates, unless personal suggestions are off", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "avara-demo",
      JSON.stringify({
        version: 1,
        state: {
          prefs: {
            homeCity: "delhi",
            moods: [],
            tier: "mid",
            tripBudget: 0,
            food: ["Vegetarian"],
            dna: { pace: 40, crowd: 35, comfort: 50, planning: 45 },
            language: "English",
          },
          privacy: {
            personalise: !location.search.includes("off"),
            shareTripsByLink: false,
            agencyContact: false,
            analytics: false,
            location: false,
          },
        },
      }),
    ),
  );
  await page.goto("/date-night");
  await ready(page);
  await expect(page.getByRole("radio", { name: "Vegetarian" })).toBeChecked();
  await page.goto("/date-night?off");
  await ready(page);
  await expect(page.getByRole("radio", { name: "Anything" })).toBeChecked();
});
