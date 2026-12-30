import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { EDITION } from "@/data/legal";
import { useUsedBrowser } from "../e2e/fixture";
import { ready, stored } from "../e2e/helpers";
import {
  allSaved,
  continueWithGoogle,
  fault,
  filed,
  fillSignIn,
  googleAnswers,
  inAccount,
  signUp,
  someone,
} from "./people";

test("the download holds what the account and the browser hold", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await page.goto("/settings/account");
  await ready(page);
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download a copy" }).click(),
  ]);
  const text = await readFile(await file.path(), "utf8"),
    copy = JSON.parse(text);
  expect(copy.account).toMatchObject({ email: asha.email, emailConfirmed: false, signsInWith: ["password"] });
  expect(copy.account.agreedTo).toContainEqual(expect.objectContaining({ about: "terms", edition: EDITION }));
  expect([copy.trips.length, copy.saved.length, copy.bookings.length, copy.quotes.length]).toEqual([4, 4, 2, 1]);
  expect(text).not.toContain(asha.password);
});

test("a permission is recorded each time it changes", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  await page.goto("/settings/privacy");
  await ready(page);
  const usage = page.getByLabel(/Anonymous usage data/);
  await usage.check();
  await expect
    .poll(async () => (await inAccount(asha.email))!.consents.map((c: { about: string }) => c.about), {
      timeout: 15_000,
    })
    .toContain("analytics");
  await usage.uncheck();
  await page.goto("/settings/account");
  const agreed = page.getByRole("region", { name: "What you’ve agreed to" }).getByRole("listitem");
  await expect.poll(async () => (await inAccount(asha.email))!.consents.length, { timeout: 15_000 }).toBe(3);
  await page.reload();
  await expect(agreed).toHaveCount(3);
  await expect(agreed.first()).toContainText("Anonymous usage data: off");
  await expect(agreed.last()).toContainText("Terms and privacy policy, December 2026");
});

test("a new name reaches the account", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  await page.goto("/profile");
  await ready(page);
  await page.getByLabel("Name").fill("Asha Somebody");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Name saved")).toBeVisible();
  await page.goto("/settings/account");
  await expect(page.getByRole("heading", { name: "Signed in as Asha Somebody" })).toBeVisible();
});

test("deleting an account needs its password, and then leaves nothing anywhere", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  const { id } = (await inAccount(asha.email))!;
  await page.goto("/settings/account");
  await ready(page);
  await page.getByRole("button", { name: "Delete my account" }).click();
  const box = page.locator("dialog[open]");
  await expect(box).toContainText("4 trips and 4 saved things");
  await box.getByRole("button", { name: "Delete it for good" }).click();
  await expect(box.getByRole("alert")).toHaveText("Type your password first.");
  await box.getByLabel("Your password").fill("not the right one");
  await box.getByRole("button", { name: "Delete it for good" }).click();
  await expect(box.getByRole("alert")).toHaveText("That isn't your password, so nothing has been deleted.");
  expect((await filed(id)).trips).toHaveLength(4);

  await box.getByLabel("Your password").fill(asha.password);
  await box.getByRole("button", { name: "Delete it for good" }).click();
  await expect(page.getByText("Your account has been deleted")).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  expect(await inAccount(asha.email)).toBeNull();
  expect(await filed(id)).toEqual({ open: false, trips: [], saved: [], preferences: null, consents: [] });
  expect(await stored(page)).toMatchObject({
    user: null,
    account: null,
    trips: [],
    saved: [],
    bookings: [],
    quotes: [],
  });
  const left = JSON.stringify(await page.context().storageState({ indexedDB: true }));
  expect(left).not.toContain(asha.email);

  await fillSignIn(page, asha);
  await expect(fault(page)).toContainText("don't go together");
});

test("someone who came with Google confirms with Google before deleting", async ({ page }) => {
  test.skip(!(await googleAnswers()), "Google's script can't be reached from here");
  const asha = someone();
  await page.goto("/sign-in");
  await ready(page);
  await continueWithGoogle(page, asha);
  await page.getByRole("checkbox", { name: /18 or over/ }).check();
  await page.getByRole("button", { name: "Open my account" }).click();
  await expect(page).toHaveURL(/\/my-trips$/);
  await allSaved(page);
  await page.goto("/settings/account");
  await ready(page);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await continueWithGoogle(page, asha, "Delete it for good");
  await expect(page.getByText("Your account has been deleted")).toBeVisible({ timeout: 15_000 });
  expect(await inAccount(asha.email)).toBeNull();
});
