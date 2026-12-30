import { expect, test, type Page } from "@playwright/test";
import { useUsedBrowser } from "../e2e/fixture";
import { ready, stored } from "../e2e/helpers";
import { allSaved, fillSignUp, inAccount, signIn, signOut, signUp, someone, titles, WRITES } from "./people";

const copyFirst = async (page: Page) => {
  await page
    .getByRole("button", { name: /^More for/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Make a copy" }).click();
};

test("losing the connection halfway through the move loses nothing, and it finishes later", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  // The account opens and two trips go up. Then the connection drops.
  let sent = 0;
  await page.route(WRITES, (r) => (++sent <= 3 ? r.continue() : r.abort()));
  await signUp(page, asha);
  await expect(page.getByText("We can't reach your account right now.")).toBeVisible({ timeout: 15_000 });
  const half = (await inAccount(asha.email))!;
  expect(half.trips).toHaveLength(2);
  expect(half.saved).toHaveLength(0);
  const here = await stored(page);
  expect(here.trips).toHaveLength(4);
  expect(here.saved).toHaveLength(4);

  // Closing the browser and coming back the next day.
  const context = page.context();
  await page.close();
  const later = await context.newPage();
  await later.goto("/my-trips");
  await allSaved(later);
  const whole = (await inAccount(asha.email))!;
  expect(titles(whole.trips)).toEqual(titles(here.trips));
  expect(whole.saved).toHaveLength(4);
  expect((await stored(later)).trips).toHaveLength(4);
});

test("changes made without a connection wait, and go up when it returns", async ({ page, context }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await page.goto("/my-trips?tab=drafts");
  await ready(page);
  await expect(page.getByText("Saved to your account")).toBeVisible();
  await context.setOffline(true);
  await copyFirst(page);
  await expect(page.getByText("1 change will go up when it can.")).toBeVisible({ timeout: 15_000 });
  expect((await inAccount(asha.email))!.trips).toHaveLength(4);
  await context.setOffline(false);
  await expect(page.getByText("Saved to your account")).toBeVisible({ timeout: 15_000 });
  expect((await inAccount(asha.email))!.trips).toHaveLength(5);
});

test("what's here can be left out of the account, and comes back after signing out", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha, false);
  await allSaved(page);
  expect((await stored(page)).trips).toHaveLength(0);
  expect((await inAccount(asha.email))!.trips).toHaveLength(0);
  await signOut(page);
  await page.goto("/my-trips?tab=drafts");
  await expect(page.getByText("Only in this browser.")).toBeVisible();
  const back = await stored(page);
  expect(back.trips).toHaveLength(4);
  expect(back.bookings).toHaveLength(2);
});

test("signing out leaves nothing for the next person on the same browser", async ({ page }) => {
  const asha = someone("Asha Test"),
    kabir = someone("Kabir Test");
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await signOut(page);
  const left = JSON.stringify(await page.context().storageState({ indexedDB: true }));
  for (const word of [asha.email, asha.name, "trip-goa", "Coco & Tide"]) expect(left).not.toContain(word);

  await fillSignUp(page, kabir);
  await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
  await allSaved(page);
  expect((await inAccount(kabir.email))!.trips).toHaveLength(0);
  await signOut(page);
  await signIn(page, asha);
  await allSaved(page);
  expect((await stored(page)).trips).toHaveLength(4);
});

test("signing out with unsent changes asks first", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await page.route(WRITES, (r) => r.abort());
  await page.goto("/my-trips?tab=drafts");
  await ready(page);
  await copyFirst(page);
  await expect(page.getByText("1 change will go up when it can.")).toBeVisible({ timeout: 15_000 });

  await page.goto("/settings/account");
  await ready(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  const box = page.locator("dialog[open]");
  await box.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(box.getByRole("heading", { name: "Not everything is saved yet" })).toBeVisible({ timeout: 15_000 });
  await expect(box).toContainText("1 change hasn't reached your account");
  await page.unroute(WRITES);
  await box.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "You’re not signed in" })).toBeVisible();
  expect((await inAccount(asha.email))!.trips).toHaveLength(5);
});

test("work cut off by a lost session waits for its owner, and nobody else sees it", async ({ page }) => {
  const asha = someone("Asha Test"),
    kabir = someone("Kabir Test");
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await page.route(WRITES, (r) => r.abort());
  await page.goto("/my-trips?tab=drafts");
  await ready(page);
  await copyFirst(page);
  await expect(page.getByText("1 change will go up when it can.")).toBeVisible({ timeout: 15_000 });
  // Some browsers clear a site's sign-in by themselves. A plain file has no script holding on to it.
  await page.goto("/robots.txt");
  await page.evaluate(
    () => new Promise((done) => (indexedDB.deleteDatabase("firebaseLocalStorageDb").onsuccess = done)),
  );
  await page.goto("/my-trips");
  await expect(page.getByText("1 change from before is still waiting here.")).toBeVisible({ timeout: 15_000 });
  await page.unroute(WRITES);

  await page.goto("/sign-in");
  await expect(page.getByText("1 change Asha Test made here hasn't reached the account yet.")).toBeVisible();
  await signUp(page, kabir);
  await allSaved(page);
  expect((await inAccount(kabir.email))!.trips).toHaveLength(0);
  await expect(page.getByText("Goa")).toHaveCount(0);
  await signOut(page);

  await signIn(page, asha);
  await allSaved(page);
  expect((await inAccount(asha.email))!.trips).toHaveLength(5);
  expect((await stored(page)).trips).toHaveLength(5);
});
