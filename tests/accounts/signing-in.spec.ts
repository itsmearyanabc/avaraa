import { expect, test } from "@playwright/test";
import { EDITION } from "@/data/legal";
import { useUsedBrowser } from "../e2e/fixture";
import { ready, stored } from "../e2e/helpers";
import {
  allSaved,
  ANY_DATA,
  continueWithGoogle,
  fault,
  fillSignIn,
  fillSignUp,
  googleAnswers,
  inAccount,
  likeLive,
  mailed,
  signIn,
  signOut,
  signUp,
  someone,
  submit,
} from "./people";

test.beforeAll(likeLive);

test("signing up opens an account with what was in the browser, and keeps the password nowhere", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  await expect(
    page
      .getByRole("link", { name: /Asha/ })
      .or(page.getByRole("button", { name: "Menu" }))
      .first(),
  ).toBeVisible();

  const held = (await inAccount(asha.email))!;
  expect(held.open).toBe(true);
  expect(held.trips.map((t: { id: string }) => t.id).sort()).toEqual([
    "trip-goa",
    "trip-hills",
    "trip-old",
    "trip-shared",
  ]);
  expect(held.saved).toHaveLength(4);
  expect(held.consents).toContainEqual(expect.objectContaining({ about: "terms", given: true, edition: EDITION }));

  const kept = JSON.stringify(await page.context().storageState({ indexedDB: true }));
  expect(kept).toContain(asha.email);
  expect(kept).not.toContain(asha.password);
});

test("nothing is opened for someone who hasn't agreed to the terms", async ({ page }) => {
  const asha = someone();
  await page.goto("/sign-up");
  await ready(page);
  await page.getByLabel("Name").fill(asha.name);
  await page.getByLabel("Email").fill(asha.email);
  await page.getByLabel("Password", { exact: true }).fill(asha.password);
  await submit(page).click();
  await expect(fault(page)).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: /18 or over/ })).toHaveAttribute("aria-invalid", "true");
  expect(await inAccount(asha.email)).toBeNull();
});

test("the form says what went wrong, and a wrong password reads the same as an unknown address", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  await signOut(page);
  const said: string[] = [];
  for (const who of [{ ...asha, password: "not the right one" }, someone()]) {
    await fillSignIn(page, who);
    await expect(fault(page)).toBeVisible();
    said.push(await fault(page).innerText());
  }
  expect(said[0]).toContain("don't go together");
  expect(said[1]).toBe(said[0]);
  await fillSignUp(page, asha);
  await expect(fault(page)).toContainText("already an account with that email");
  await page.route("**/accounts:signInWithPassword*", (r) => r.abort());
  await fillSignIn(page, asha);
  await expect(fault(page)).toContainText("Check your connection");
});

test("a forgotten password is replaced by email", async ({ page }) => {
  const asha = someone(),
    fresh = { ...asha, password: "an entirely new password" };
  await signUp(page, asha);
  await signOut(page);
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgotten your password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await ready(page);
  await page.getByLabel("Email").fill(asha.email);
  await submit(page).click();
  // The answer takes the focus, so a screen reader hears it.
  await expect(page.locator("main :focus")).toContainText("Check your email");
  await expect(page.getByText("If there’s an account for")).toBeVisible();

  const link = (await mailed(asha.email, "PASSWORD_RESET"))!;
  await page.goto(link);
  await ready(page);
  await expect(page.getByText(asha.email)).toBeVisible();
  await page.getByLabel("New password").fill("short");
  await submit(page).click();
  await expect(fault(page)).toBeVisible();
  await page.getByLabel("New password").fill(fresh.password);
  await submit(page).click();
  await expect(page.getByRole("heading", { name: "That's changed" })).toBeVisible();

  await fillSignIn(page, asha);
  await expect(fault(page)).toContainText("don't go together");
  await signIn(page, fresh);
  // The same link never works twice.
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "That link won't open" })).toBeVisible();
});

test("asking for a new password never says whether an address has an account", async ({ page }) => {
  const nobody = someone();
  await page.goto("/forgot-password");
  await ready(page);
  await page.getByLabel("Email").fill(nobody.email);
  await submit(page).click();
  await expect(page.getByText("If there’s an account for")).toBeVisible();
  expect(await mailed(nobody.email, "PASSWORD_RESET")).toBeNull();
});

test("an email address is confirmed by a press, not by opening the link", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  await page.goto("/settings/account");
  await expect(page.getByText("Not confirmed yet.")).toBeVisible();
  await page.goto((await mailed(asha.email, "VERIFY_EMAIL"))!);
  await expect(page.getByRole("heading", { name: "Is this email yours?" })).toBeVisible();
  await page.getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByRole("heading", { name: "Thanks, that's confirmed" })).toBeVisible();
  await page.goto("/settings/account");
  await expect(page.getByText(`${asha.email}, confirmed`)).toBeVisible();
});

test("a sign-up that is cut off halfway can be finished", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await page.route(ANY_DATA, (r) => r.abort());
  await fillSignUp(page, asha);
  await expect(page.getByRole("heading", { name: "One last thing, Asha" })).toBeVisible({ timeout: 15_000 });
  await expect(fault(page)).toContainText("Check your connection");
  // They give up for today. Nothing has left the browser, and nothing in it has changed.
  expect((await stored(page)).trips).toHaveLength(4);
  expect((await inAccount(asha.email))!.open).toBe(false);
  await page.unroute(ANY_DATA);

  await fillSignIn(page, asha);
  await expect(page.getByRole("heading", { name: "One last thing, Asha" })).toBeVisible();
  await page.getByRole("button", { name: "Open my account" }).click();
  await expect(page.getByRole("checkbox", { name: /18 or over/ })).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("checkbox", { name: /18 or over/ }).check();
  await page.getByRole("button", { name: "Open my account" }).click();
  await expect(page).toHaveURL(/\/my-trips$/);
  await allSaved(page);
  expect((await inAccount(asha.email))!.trips).toHaveLength(4);
});

test("signing in only ever returns to a page on this site", async ({ page }) => {
  const asha = someone();
  await signUp(page, asha);
  for (const [next, lands] of [
    ["//example.com", /localhost:\d+\/my-trips$/],
    ["https://example.com", /localhost:\d+\/my-trips$/],
    ["/\\example.com", /localhost:\d+\/my-trips$/],
    ["/saved?in=Someday", /localhost:\d+\/saved\?in=Someday$/],
  ] as const) {
    await signOut(page);
    await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
    await ready(page);
    await page.getByLabel("Email").fill(asha.email);
    await page.getByLabel("Password", { exact: true }).fill(asha.password);
    await submit(page).click();
    await expect(page).toHaveURL(lands);
  }
});

test.describe("with Google", () => {
  test.beforeEach(async () => test.skip(!(await googleAnswers()), "Google's script can't be reached from here"));

  test("nothing is kept until the terms are agreed to, and changing your mind leaves nothing", async ({ page }) => {
    const asha = someone();
    await page.goto("/sign-in");
    await ready(page);
    await continueWithGoogle(page, asha);
    await expect(page.getByRole("heading", { name: "One last thing, Asha" })).toBeVisible({ timeout: 15_000 });
    expect((await inAccount(asha.email))!.open).toBe(false);
    await page.getByRole("button", { name: "Stop, and forget me" }).click();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect.poll(() => inAccount(asha.email)).toBeNull();

    await continueWithGoogle(page, asha);
    await page.getByRole("checkbox", { name: /18 or over/ }).check();
    await page.getByRole("button", { name: "Open my account" }).click();
    await expect(page).toHaveURL(/\/my-trips$/);
    await page.goto("/settings/account");
    await expect(page.getByText("With Google.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Change my password" })).toHaveCount(0);

    // Next time there is nothing left to agree to.
    await signOut(page);
    await page.goto("/sign-in");
    await ready(page);
    await continueWithGoogle(page, asha);
    await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
  });

  test("closing Google's window leaves the form ready for another go", async ({ page }) => {
    await page.goto("/sign-in");
    await ready(page);
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      page.getByRole("button", { name: "Continue with Google" }).click(),
    ]);
    await popup.close();
    await expect(page.getByText("If you closed it, press the button again.")).toBeVisible();
    await expect(submit(page)).toBeEnabled();
    await expect(fault(page)).toContainText("Google's window closed", { timeout: 20_000 });
  });
});
