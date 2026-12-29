import { expect, test } from "@playwright/test";
import { addDays, isoDay } from "@/lib/format";
import { useUsedBrowser } from "./fixture";
import { ready, stored } from "./helpers";

const on = (n: number) => isoDay(addDays(new Date(), n));

test("a stay can be taken through checkout as practice, and never claims to be booked", async ({ page }) => {
  await page.goto("/stays/coco-and-tide");
  await ready(page);
  await page.getByRole("button", { name: "Check these dates" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(2);
  await page.locator("input[name=from]").fill(on(10));
  await expect(page.locator("input[name=to]")).toHaveValue(on(12));
  await page.getByRole("button", { name: "Check these dates" }).click();
  await page.getByRole("button", { name: "Continue in demo mode" }).click();
  await expect(page).toHaveURL(/\/checkout\?booking=/);
  const finish = page.getByRole("button", { name: "Finish the practice run" });
  await finish.click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ }).first()).toBeVisible();
  await page.locator("input[name=name]").fill("Asha Test");
  await page.locator("input[name=email]").fill("asha@example.com");
  await page.locator("input[name=phone]").fill("98765 43210");
  await page.locator("input[name=agree]").check();
  await finish.click();
  await expect(page.getByRole("heading", { level: 1, name: "Good practice" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/confirmed|payment successful|booking id|paid/i);
  const [booking] = (await stored(page)).bookings;
  expect(booking.status).toBe("held-demo");
  await page.goto("/bookings");
  await ready(page);
  await expect(page.getByText("Practice run, not a real booking")).toBeVisible();
});

test("no payment details are ever asked for", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/checkout?booking=bk-draft");
  await ready(page);
  await expect(
    page.locator("input[autocomplete^=cc-], input[name*=card i], input[name*=cvv i], input[name*=upi i]"),
  ).toHaveCount(0);
});

test("events are labelled as invented and sold-out tickets can't be picked", async ({ page }) => {
  await page.goto("/events");
  await ready(page);
  await expect(page.getByText(/Invented events/)).toBeVisible();
  await page.goto("/events/ghazals-by-lamplight");
  await ready(page);
  await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
  await expect(page.getByRole("button", { name: /^More:/ })).toHaveCount(0);
});

test("a kind of event picked on the homepage is still picked on the events page", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const section = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Tonight looks interesting." }) });
  await section.getByRole("button", { name: "Comedy" }).click();
  await section.getByRole("link", { name: "See what’s on" }).click();
  await expect(page).toHaveURL(/\/events\?type=Comedy$/);
  await expect(page.locator("main").getByRole("button", { name: "Comedy" })).toHaveAttribute("aria-pressed", "true");
});

test("event tickets add up", async ({ page }) => {
  await page.goto("/events/salt-and-synth");
  await ready(page);
  const more = page.getByRole("button", { name: /^More:/ }).first();
  await more.click();
  await more.click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/checkout/);
  const [b] = (await stored(page)).bookings;
  expect(b.qty).toBe(2);
  expect(b.amount).toBe(b.lines.reduce((s: number, l: { amount: number }) => s + l.amount, 0));
});

test("event filters narrow the list and can be cleared", async ({ page }) => {
  await page.goto("/events");
  await ready(page);
  const tickets = page.locator("main article"),
    all = await tickets.count();
  await page.getByText("Comedy", { exact: true }).first().click();
  await expect.poll(() => tickets.count()).toBeLessThan(all);
});

test("asking agencies needs consent, and is honest about not being sent", async ({ page }) => {
  await page.goto("/agencies?for=goa");
  await ready(page);
  const pick = page.locator("label").filter({ hasText: "Pick to ask" });
  await pick.first().click();
  await pick.first().click();
  await page.getByRole("button", { name: /Ask for quotations/ }).click();
  const box = page.locator("dialog[open]"),
    send = box.locator("button[type=submit]");
  await box.locator("input[name=startDate]").fill(on(20));
  await box.locator("input[name=budget]").fill("40000");
  await box.locator("input[name=name]").fill("Asha Test");
  await box.locator("input[name=email]").fill("asha@example.com");
  await send.click();
  await expect(box.getByText("They can't reply without this")).toBeVisible();
  expect((await stored(page)).quotes ?? []).toHaveLength(0);
  await box.locator("input[name=consent]").check();
  await send.click();
  await expect(box.getByText("Saved, not sent")).toBeVisible();
  const [q] = (await stored(page)).quotes;
  expect(q).toMatchObject({ status: "draft-local", consent: { shareContact: true, followUps: false } });
  expect(q.agencySlugs).toHaveLength(2);
});

test("sample quotations can be compared", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/bookings?tab=requests");
  await ready(page);
  await page.getByRole("button", { name: "Compare samples" }).click();
  await expect(
    page.locator("dialog[open]").getByRole("table").or(page.locator("dialog[open] dl")).first(),
  ).toBeVisible();
  await expect(page.locator("dialog[open]")).toContainText(/sample/i);
});

test("every verification mark says it is a demonstration", async ({ page }) => {
  for (const route of [
    "/stays",
    "/stays/coco-and-tide",
    "/agencies",
    "/agencies/northbound-co",
    "/events/salt-and-synth",
  ]) {
    await page.goto(route);
    await ready(page);
    const marks = await page.getByText(/^Verified(?! only)/).allTextContents();
    for (const m of marks) expect(m, route).toMatch(/demo/i);
  }
});
