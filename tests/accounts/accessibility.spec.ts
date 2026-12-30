import { expect, test, type Page } from "@playwright/test";
import { useUsedBrowser } from "../e2e/fixture";
import { accessible, headerIsClear, noSidewaysScroll, readThrough, ready, watch } from "../e2e/helpers";
import { allSaved, ANY_DATA, fillSignIn, fillSignUp, mailed, signOut, signUp, someone, submit, WRITES } from "./people";

/** The pages nobody sees without an account, and the moments when something has gone wrong. */
const audit = async (page: Page) => {
  await page.waitForTimeout(450);
  await noSidewaysScroll(page);
  await accessible(page);
};
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("every page about an account, signed in", async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watch(page);
  await useUsedBrowser(page);
  await signUp(page, someone());
  await allSaved(page);
  await audit(page);
  for (const route of ["/settings/account", "/settings", "/settings/privacy", "/profile", "/saved", "/sign-in"]) {
    await page.goto(route);
    await ready(page);
    await readThrough(page);
    await headerIsClear(page);
    await audit(page);
  }
  await page.goto("/settings/account");
  await ready(page);
  for (const name of ["Sign out", "Delete my account"]) {
    await page.getByRole("button", { name }).click();
    await expect(page.locator("dialog[open]")).toBeVisible();
    await audit(page);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

test("a small phone fits every page about an account", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const asha = someone();
  await fillSignUp(page, asha);
  await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
  for (const route of ["/my-trips", "/settings/account", "/profile", "/sign-in", "/forgot-password", "/email-link"]) {
    await page.goto(route);
    await ready(page);
    await noSidewaysScroll(page);
  }
});

test("the form when it says no, and the step before an account opens", async ({ page }) => {
  await fillSignIn(page, someone());
  await expect(page.locator("main form").getByRole("alert")).toBeVisible();
  await audit(page);
  await useUsedBrowser(page);
  await page.route(ANY_DATA, (r) => r.abort());
  await fillSignUp(page, someone());
  await expect(page.getByRole("heading", { name: /^One last thing/ })).toBeVisible({ timeout: 15_000 });
  await audit(page);
});

test("the pages an email leads to", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  const confirm = (await mailed(asha.email, "VERIFY_EMAIL"))!;
  await signOut(page);
  await audit(page);
  await page.goto("/forgot-password");
  await ready(page);
  await page.getByLabel("Email").fill(asha.email);
  await submit(page).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await audit(page);
  await page.goto((await mailed(asha.email, "PASSWORD_RESET"))!);
  await expect(page.getByLabel("New password")).toBeVisible();
  await audit(page);
  await page.goto(confirm);
  await expect(page.getByRole("button", { name: "Yes, it's mine" })).toBeVisible();
  await audit(page);
  await page.goto("/email-link?mode=resetPassword&oobCode=made-up");
  await expect(page.getByRole("heading", { name: "That link won't open" })).toBeVisible();
  await audit(page);
});

test("when the account can't be reached", async ({ page }) => {
  await useUsedBrowser(page);
  await signUp(page, someone());
  await allSaved(page);
  await page.route(WRITES, (r) => r.abort());
  await page.goto("/my-trips?tab=drafts");
  await ready(page);
  await page
    .getByRole("button", { name: /^More for/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Make a copy" }).click();
  await expect(page.getByText("We can't reach your account right now.")).toBeVisible({ timeout: 15_000 });
  await audit(page);
  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.locator("dialog[open]").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Not everything is saved yet" })).toBeVisible({ timeout: 15_000 });
  await audit(page);
});
