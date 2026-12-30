/**
 * The published code against a copy of Firebase on this computer: signing in with Google, being turned away, the
 * first owner, real numbers, one change, and signing out. The four parts follow each other.
 */
import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { expect, test, type Page } from "@playwright/test";
import { Timestamp } from "firebase/firestore";
import { dayOf } from "../../src/data/labels";
import { headline } from "../../src/data/metrics";
import { sampleSource } from "../../src/data/sample";
import { put, seed, start } from "../rules/setup";

test.describe.configure({ mode: "serial" });
const NOW = new Date(),
  WEEKS = [4, 6, 5, 9, 8, 12, 14];
let env: RulesTestEnvironment, page: Page, uid: string;
const refused: string[] = [];

test.beforeAll(async ({ browser }) => {
  env = await start("demo-avara");
  await env.clearFirestore();
  await fetch("http://127.0.0.1:9199/emulator/v1/projects/demo-avara/accounts", { method: "DELETE" });
  await seed(env, NOW, WEEKS);
  page = await browser.newPage();
  // Anything the published headers would block shows up here.
  page.on("console", (m) => /Content.Security.Policy/i.test(m.text()) && refused.push(m.text()));
});
test.afterAll(async () => {
  await page.close();
  await env.cleanup();
});

/** Firebase's local copy shows a page of its own where Google's would be. */
async function google(who: { email: string; name: string }, known = false) {
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  const popup = await opened;
  if (known) await popup.getByText(who.email).click();
  else {
    const email = popup.locator("#email-input");
    // The button is there a moment before the script behind it is.
    await expect(async () => {
      await popup.getByRole("button", { name: "Add new account" }).click({ timeout: 1000 });
      await expect(email).toBeVisible({ timeout: 1000 });
    }).toPass();
    await email.fill(who.email);
    await popup.locator("#display-name-input").fill(who.name);
    await popup.locator("#sign-in").click();
  }
}
const ME = { email: "first-owner@example.com", name: "First Owner" };

test("a stranger is turned away, and told what an owner needs", async () => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("For the Avara team");
  await google(ME);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You're not on the team");
  await expect(page.getByText(ME.email)).toBeVisible();
  uid = await page.locator("code").innerText();
  expect(uid).toMatch(/^\w{20,}$/);
  // Typing an address doesn't get anyone further.
  await page.goto("/people");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You're not on the team");
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("the first owner is added by hand, and then sees the real numbers", async () => {
  await put(env, {
    [`admins/${uid}`]: { name: ME.name, email: ME.email, role: "owner", since: Timestamp.now() },
  });
  await google(ME, true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("People");
  await page.getByRole("link", { name: "Avara admin, today" }).click();
  const expected = await headline(sampleSource(NOW, WEEKS, 0), dayOf(NOW)),
    say = (name: string) => page.locator("dl > div").filter({ hasText: name }).locator("dd").first();
  await expect(say("Yesterday (DAU)")).toHaveText(String(expected.dau));
  await expect(say("Last 7 days (WAU)")).toHaveText(String(expected.wau));
  await expect(say("Last 30 days (MAU)")).toHaveText(String(expected.mau));
  await expect(say("Everyone")).toHaveText(String(expected.everyone));
  // Nothing on this page is invented, so nothing says it is.
  await expect(page.getByText("Sample data")).toHaveCount(0);
});

test("a change reaches the database together with its line in the history", async () => {
  await page.getByRole("link", { name: "People" }).click();
  await page.getByLabel("Find someone").fill("sample");
  await expect(page.getByText("starts with")).toBeVisible();
  await page.getByLabel("Find someone").fill("");
  await page.getByRole("row").nth(1).getByRole("link").click();
  const name = page.getByRole("heading", { level: 1 });
  await expect(name).not.toHaveText("Person");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause this account" }).click();
  await page.getByRole("dialog").getByLabel("Why?").fill("Sends adverts to strangers.");
  await page.getByRole("dialog").getByRole("button", { name: "Pause the account" }).click();
  await expect(page.getByRole("region", { name: "About them" })).toContainText("Paused");
  const paused = await name.innerText();
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByText(`First Owner paused ${paused}`)).toBeVisible();
  await expect(page.getByText("Sends adverts to strangers.")).toBeVisible();
});

test("every page of an owner opens on the real database", async () => {
  for (const name of ["Places", "Businesses", "Reports", "Money", "Team", "History", "Connections", "Today"]) {
    await page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
});

test("signing out leaves nothing behind", async () => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("For the Avara team");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("For the Avara team");
  await expect(page.getByText("example.com")).toHaveCount(0);
  expect(refused).toEqual([]);
});
