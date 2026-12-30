import { devices, expect, test as base, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { tripHref } from "@/lib/site";
import { useUsedBrowser } from "../e2e/fixture";
import { ready, stored } from "../e2e/helpers";
import { addNote, allSaved, inAccount, signIn, signUp, someone, titles } from "./people";

/*
 * The whole point of accounts, tried the way people will: two browsers that share nothing, each its own program with its own
 * storage. One is a laptop and the other a phone.
 */
const test = base.extend<{ laptop: Page; phone: Page }>({
  laptop: async ({ playwright, baseURL }, run) => {
    const { browser, page } = await open(await playwright.chromium.launch(), baseURL!, {
      viewport: { width: 1440, height: 900 },
    });
    await run(page);
    await browser.close();
  },
  phone: async ({ playwright, baseURL }, run) => {
    const { browser, page } = await open(await playwright.chromium.launch(), baseURL!, devices["Pixel 7"]);
    await run(page);
    await browser.close();
  },
});
async function open(browser: Browser, baseURL: string, like: Parameters<Browser["newContext"]>[0]) {
  const context: BrowserContext = await browser.newContext({
    ...like,
    baseURL,
    locale: "en-IN",
    timezoneId: "Asia/Kolkata",
  });
  return { browser, page: await context.newPage() };
}
/** Coming back to a page checks the account once a minute has passed, so ask for it here instead of waiting. */
async function lookAgain(page: Page) {
  await page.goto("/settings/account");
  await ready(page);
  await page.getByRole("button", { name: "Check now" }).click();
  await expect(page.getByRole("button", { name: "Check now" })).toBeEnabled();
  await expect(page.getByText("Saved to your account")).toBeVisible();
}

test("a trip saved on a laptop is on the phone, and the phone's changes come back", async ({ laptop, phone }) => {
  const asha = someone();
  await laptop.goto("/plan?q=3 days in Goa");
  await ready(laptop);
  await expect(laptop.getByRole("button", { name: "Stop" })).toHaveCount(0, { timeout: 20_000 });
  await laptop.getByRole("button", { name: "Save trip" }).first().click();
  const id = (await stored(laptop)).trips[0].id;
  await signUp(laptop, asha);
  await allSaved(laptop);

  // The phone has never seen this trip.
  await phone.goto(tripHref(id));
  await expect(phone.getByRole("heading", { name: "That trip isn't on this device" })).toBeVisible();
  await phone.getByRole("link", { name: "Sign in to look for it" }).click();
  await ready(phone);
  await phone.getByLabel("Email").fill(asha.email);
  await phone.getByLabel("Password", { exact: true }).fill(asha.password);
  await phone.locator("main form button[type=submit]").click();
  await expect(phone.getByRole("heading", { level: 1, name: "3 days in Goa" })).toBeVisible({ timeout: 15_000 });

  await addNote(phone, "Window seat on the left, going south");
  await phone.goto("/destinations/varkala");
  await ready(phone);
  await phone.getByRole("button", { name: /^Save/ }).first().click();
  await allSaved(phone);

  await lookAgain(laptop);
  await laptop.goto(tripHref(id));
  await expect(laptop.getByText("Window seat on the left, going south")).toBeVisible();
  await laptop.goto("/saved");
  await expect(laptop.getByRole("heading", { name: "Varkala" }).first()).toBeVisible();
});

test("deleting a trip in one browser takes it out of the other", async ({ laptop, phone }) => {
  const asha = someone();
  await useUsedBrowser(laptop);
  await signUp(laptop, asha);
  await allSaved(laptop);
  await signIn(phone, asha);
  await allSaved(phone);
  expect(titles((await stored(phone)).trips)).toEqual(titles((await stored(laptop)).trips));

  await phone.goto(tripHref("trip-hills"));
  await ready(phone);
  await phone.getByRole("button", { name: "More", exact: true }).click();
  await phone.getByRole("button", { name: "Delete trip" }).click();
  await expect(phone.locator("dialog[open]")).toContainText("your account and every device you use");
  await phone
    .locator("dialog[open]")
    .getByRole("button", { name: /^Delete/ })
    .click();
  await allSaved(phone);
  await expect.poll(async () => (await inAccount(asha.email))!.trips.length).toBe(3);

  await lookAgain(laptop);
  expect((await stored(laptop)).trips.map((t: { id: string }) => t.id)).not.toContain("trip-hills");
  await laptop.goto(tripHref("trip-hills"));
  await expect(laptop.getByRole("heading", { name: "That trip isn't in your account" })).toBeVisible();
});

test("a trip changed in both places at once is kept both ways", async ({ laptop, phone }) => {
  const asha = someone();
  await useUsedBrowser(laptop);
  await signUp(laptop, asha);
  await allSaved(laptop);
  await signIn(phone, asha);
  await allSaved(phone);

  // The phone goes underground with the trip open. Meanwhile somebody edits it at home.
  await phone.goto(tripHref("trip-goa"));
  await ready(phone);
  await phone.context().setOffline(true);
  await addNote(phone, "Written on the metro");
  await laptop.goto(tripHref("trip-goa"));
  await ready(laptop);
  await addNote(laptop, "Written at the kitchen table");
  await allSaved(laptop);
  await phone.context().setOffline(false);
  await allSaved(phone);
  await lookAgain(laptop);

  for (const page of [laptop, phone]) {
    const { trips } = await stored(page);
    expect(trips).toHaveLength(5);
    const notes = JSON.stringify(trips.map((t: { notes: unknown }) => t.notes));
    expect(notes).toContain("Written on the metro");
    expect(notes).toContain("Written at the kitchen table");
    expect(titles(trips).filter((t) => t.includes("(other version)"))).toHaveLength(1);
  }
});

test("deleting the account signs the other browser out and clears it", async ({ laptop, phone }) => {
  const asha = someone();
  await useUsedBrowser(laptop);
  await signUp(laptop, asha);
  await allSaved(laptop);
  await signIn(phone, asha);
  await allSaved(phone);

  await laptop.goto("/settings/account");
  await ready(laptop);
  await laptop.getByRole("button", { name: "Delete my account" }).click();
  await laptop.locator("dialog[open]").getByLabel("Your password").fill(asha.password);
  await laptop.locator("dialog[open]").getByRole("button", { name: "Delete it for good" }).click();
  await expect(laptop.getByText("Your account has been deleted")).toBeVisible({ timeout: 15_000 });

  await phone.goto("/my-trips");
  await expect(phone.getByText("You've been signed out.").first()).toBeVisible({ timeout: 15_000 });
  const left = await stored(phone);
  expect(left).toMatchObject({ user: null, account: null, trips: [], saved: [] });
});
