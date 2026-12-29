import { expect, test, type Page } from "@playwright/test";
import { tripHref } from "@/lib/site";
import { useUsedBrowser } from "./fixture";
import { ready, stored } from "./helpers";

const showPlan = async (page: Page) => {
  const tab = page.getByRole("button", { name: /^Itinerary/ });
  if (await tab.isVisible()) await tab.click();
};
const showChat = async (page: Page) => {
  const tab = page.getByRole("button", { name: /^Chat/ });
  if (await tab.isVisible()) await tab.click();
};
/** Avara has finished replying when the stop button is gone. */
const settled = (page: Page) => expect(page.getByRole("button", { name: "Stop" })).toHaveCount(0, { timeout: 20_000 });
const say = async (page: Page, text: string) => {
  await showChat(page);
  await page.locator("#chat-box").fill(text);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-asked]").last()).toContainText(text);
  await settled(page);
};
const things = (page: Page) =>
  page
    .locator("section[aria-labelledby^=day-]")
    .evaluateAll((days) => days.map((d) => [...d.querySelectorAll("h4")].map((h) => h.textContent)));
const rupees = (s: string) => Number(s.replace(/[^\d]/g, ""));

test("one sentence on the homepage becomes an itinerary", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByLabel("Tell Avara what you feel like doing").fill("3 days in Goa from Mumbai under ₹30,000");
  await page.locator("form[aria-label='Plan a trip'] button[type=submit]").click();
  await expect(page).toHaveURL(/\/plan$/);
  await settled(page);
  await showPlan(page);
  await expect(page.getByRole("heading", { name: "3 days in Goa" })).toBeVisible();
  const [trip] = (await stored(page)).trips;
  expect(trip).toMatchObject({ from: "mumbai", destinations: ["goa"], budget: 30000, status: "draft" });
  expect(trip.days).toHaveLength(3);
});

test("optional details travel with the sentence", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Add details" }).click();
  const box = page.locator("dialog[open]");
  await box.getByLabel("Going to").selectOption("udaipur");
  await box.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("list", { name: "Trip details" })).toContainText("Udaipur");
  await page.locator("form[aria-label='Plan a trip'] button[type=submit]").click();
  await expect
    .poll(async () => (await stored(page)).trips?.[0]?.destinations, { timeout: 20_000 })
    .toEqual(["udaipur"]);
});

test("a vague request gets three places to choose from", async ({ page }) => {
  await page.goto("/plan?q=Where should I go this weekend?");
  await ready(page);
  await settled(page);
  await showChat(page);
  const picks = page
    .getByRole("region", { name: "Conversation with Avara" })
    .getByRole("button", { name: /^Plan / })
    .filter({ hasText: "Plan this" });
  await expect(picks).toHaveCount(3);
  await picks.first().click();
  await expect.poll(async () => (await stored(page)).trips?.length, { timeout: 20_000 }).toBe(1);
});

test("a plan can be changed by asking", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/plan");
  await ready(page);
  const trip = async () => {
    const s = await stored(page);
    return s.trips.find((t: { id: string }) => t.id === s.activeTripId);
  };
  await say(page, "add a day");
  expect((await trip()).days).toHaveLength(4);
  await say(page, "swap goa for gokarna");
  expect((await trip()).destinations).toEqual(["gokarna"]);
  await say(page, "keep it under ₹18,000");
  expect((await trip()).budget).toBe(18000);
  await say(page, "ek din kam karo");
  expect((await trip()).days).toHaveLength(3);
  await expect(page.locator("p[lang=hi]")).toHaveCount(0);
  await say(page, "एक दिन और जोड़ो");
  expect((await trip()).days).toHaveLength(4);
  await expect(page.locator("[data-asked] ~ li p[lang=hi]").last()).toBeVisible();
});

test("a plan can be changed by hand, with undo", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/plan");
  await ready(page);
  await showPlan(page);
  const before = await things(page),
    name = before[1][0]!;
  await page.getByRole("button", { name: `Change ${name}` }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  expect((await things(page)).flat()).not.toContain(name);
  await page.getByRole("button", { name: "Undo" }).last().click();
  expect(await things(page)).toEqual(before);

  await page.getByRole("button", { name: `Change ${name}` }).click();
  await page.getByLabel(`Move ${name} to another day`).selectOption({ label: "Day 3" });
  expect((await things(page))[2]).toContain(name);

  await page.getByRole("button", { name: "Add something" }).first().click();
  const box = page.locator("dialog[open]");
  await box.getByRole("button", { name: /^Add to day/ }).click();
  await expect(box.getByRole("alert")).toBeVisible();
  await box.getByLabel("What is it?").fill("Lunch with Riya");
  await box.getByRole("button", { name: /^Add to day/ }).click();
  expect((await things(page))[0]).toContain("Lunch with Riya");

  await page.getByRole("button", { name: "Remove this day" }).last().click();
  expect(await things(page)).toHaveLength(2);
  await page.reload();
  await ready(page);
  await showPlan(page);
  expect(await things(page)).toHaveLength(2);
});

test("activities can be dragged to another day", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones use the Earlier and Later buttons");
  await useUsedBrowser(page);
  await page.goto("/plan");
  await ready(page);
  const before = await things(page),
    grip = page.locator("button.cursor-grab"),
    first = before[0].length;
  await grip.nth(first).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(200);
  const from = (await grip.nth(first).boundingBox())!,
    to = (await grip.nth(0).boundingBox())!;
  await page.mouse.move(from.x + 15, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + 15, to.y - 6, { steps: 24 });
  await page.waitForTimeout(80);
  await page.mouse.up();
  await expect.poll(async () => (await things(page))[0]).toContain(before[1][0]);
});

test("the estimate is the sum of its lines", async ({ page, isMobile }) => {
  test.skip(isMobile, "The same component is checked on desktop");
  await useUsedBrowser(page);
  await page.goto(tripHref("trip-goa"));
  await ready(page);
  const card = page.locator("aside section", { has: page.getByRole("heading", { name: "What it comes to" }) });
  const total = rupees((await card.locator("strong").first().textContent())!),
    lines = (await card.locator("dd").allTextContents()).map(rupees);
  expect(lines.length).toBeGreaterThanOrEqual(4);
  expect(lines.reduce((a, b) => a + b, 0)).toBe(total);
});

test("saving moves a draft into My Trips and survives a reload", async ({ page }) => {
  await page.goto("/plan?q=3 days in Varkala");
  await ready(page);
  await settled(page);
  await showPlan(page);
  await page
    .getByRole("button", { name: /Save trip/ })
    .locator("visible=true")
    .first()
    .click();
  await page.goto("/my-trips?tab=saved");
  await page.reload();
  await ready(page);
  await expect(page.getByRole("link", { name: "3 days in Varkala" })).toBeVisible();
});

test("a shared link carries the plan and leaves private things behind", async ({ page, browser }) => {
  await useUsedBrowser(page);
  await page.goto(tripHref("trip-goa"));
  await ready(page);
  await page.getByRole("button", { name: "Share" }).click();
  const link = await page.getByLabel("Trip link").inputValue();
  expect(link).toContain("/trips/shared#");
  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await ready(other);
  await expect(other.getByRole("heading", { level: 1, name: "3 days in Goa" })).toBeVisible();
  await expect(other.getByText("Ask about late check-out")).toHaveCount(0);
  await expect(other.getByText(/of ₹30,000/)).toHaveCount(0);
  await other.getByRole("button", { name: "Keep a copy" }).click();
  await expect(other).toHaveURL(/\/trips\//);
  const [copy] = (await stored(other)).trips;
  expect(copy.notes).toEqual([]);
  expect(copy.budget).toBeUndefined();
  await other.context().close();
});

test("a damaged link is explained, not crashed on", async ({ page }) => {
  for (const code of ["", "nonsense", "eyJhIjoxfQ"]) {
    await page.goto(`/trips/shared#${code}`);
    await page.reload();
    await expect(page.getByRole("heading", { name: "This link lost its way" })).toBeVisible();
  }
});

test("trips export as a calendar file and as text", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto(tripHref("trip-goa"));
  await ready(page);
  const save = async (item: string) => {
    await page.getByRole("button", { name: "Export" }).click();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: new RegExp(`^${item}`) }).click(),
    ]);
    const stream = await file.createReadStream();
    let text = "";
    for await (const c of stream) text += c;
    return { name: file.suggestedFilename(), text };
  };
  const ics = await save("Add to calendar");
  expect(ics.name).toBe("3-days-in-goa.ics");
  expect(ics.text).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(ics.text).toContain("BEGIN:VEVENT");
  expect(ics.text.trim()).toMatch(/END:VCALENDAR$/);
  expect(ics.text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBeTruthy();
  const txt = await save("Text file");
  expect(txt.name).toBe("3-days-in-goa.txt");
  expect(txt.text).toContain("Day 1");
});

test("earlier conversations are kept and can be reopened", async ({ page }) => {
  await page.goto("/plan?q=3 days in Hampi");
  await ready(page);
  await settled(page);
  await showChat(page);
  await page.getByRole("button", { name: "Start a new conversation" }).click();
  await expect(page.locator("[data-asked]")).toHaveCount(0);
  await page.getByRole("button", { name: "Earlier conversations" }).click();
  await page.locator("dialog[open]").getByRole("button", { name: /Hampi/ }).first().click();
  await expect(page.locator("[data-asked]")).toHaveCount(1);
});
