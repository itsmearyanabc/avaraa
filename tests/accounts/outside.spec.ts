import { expect, test } from "@playwright/test";
import { ACCOUNT_HOSTS } from "@/services/firebase/project";
import { ready } from "../e2e/helpers";
import { allSaved, signOut, signUp, someone } from "./people";

/*
 * This is the one place where the site may contact another company, and the list is short on purpose. If this fails, something
 * new is calling out. Either stop it, or add the address in services/firebase/project.ts and say so in the privacy policy.
 */
test("Firebase is contacted only once someone uses an account, and nobody else ever is", async ({ page, baseURL }) => {
  const own = new URL(baseURL!).host,
    asked = new Set<string>();
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (/^(https?|wss?):$/.test(u.protocol) && u.host !== own) asked.add(u.host);
  });
  const visit = async (...routes: string[]) => {
    for (const route of routes) {
      await page.goto(route);
      await ready(page);
      await page.waitForTimeout(700);
    }
  };
  // Every page that knows about accounts, looked at by somebody without one.
  await visit("/", "/plan?q=3 days in Goa", "/my-trips", "/saved", "/profile", "/settings", "/settings/account");
  await visit("/sign-in", "/sign-up", "/forgot-password", "/email-link", "/privacy");
  expect([...asked]).toEqual([]);

  await signUp(page, someone());
  await allSaved(page);
  await visit("/settings/account", "/profile", "/saved", "/");
  expect(asked.size).toBeGreaterThan(0);
  expect(ACCOUNT_HOSTS).toEqual(expect.arrayContaining([...asked]));

  await signOut(page);
  asked.clear();
  await visit("/", "/my-trips", "/settings/account", "/sign-in");
  expect([...asked]).toEqual([]);
});
