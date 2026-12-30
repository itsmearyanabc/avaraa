import { expect, test } from "@playwright/test";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { tripHref } from "@/lib/site";
import { useUsedBrowser } from "./fixture";
import { ready, stored } from "./helpers";

/* With accounts switched on, tests/accounts covers signing up and signing in instead. */
const noAccounts = () => test.skip(HAS_ACCOUNTS, "Only for a build without accounts");

test("signing up explains that accounts aren't connected and never keeps the password", async ({ page }) => {
  noAccounts();
  await page.goto("/sign-up");
  await ready(page);
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(4);
  await page.getByLabel("Name").fill("Asha Test");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByLabel("Password", { exact: true }).fill("long enough to pass");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByRole("button", { name: "Use a demo profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByText("Asha Test").first()).toBeVisible();
  const state = JSON.stringify(await stored(page));
  expect(state).toContain('"provenance":"demo"');
  expect(state).not.toContain("long enough to pass");
});

test("sign-in only ever returns to a page on this site", async ({ page }) => {
  noAccounts();
  for (const next of ["//example.com", "https://example.com", "/\\example.com"]) {
    await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
    await ready(page);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await ready(page);
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Password", { exact: true }).fill("whatever works");
    await page.locator("form button[type=submit]").click();
    await page.getByRole("button", { name: "Use a demo profile" }).click();
    await expect(page).toHaveURL(/localhost:\d+\/profile$/);
  }
});

test("settings persist, and erase really erases", async ({ page }) => {
  await useUsedBrowser(page);
  await page.goto("/settings");
  await ready(page);
  await page.getByText("Hinglish", { exact: true }).click();
  await page.getByLabel(/Weekend ideas/).check();
  await page.reload();
  await ready(page);
  await expect(page.getByRole("radio", { name: "Hinglish" })).toBeChecked();
  await expect(page.getByLabel(/Weekend ideas/)).toBeChecked();
  await page.getByRole("button", { name: "Erase everything" }).click();
  await page.locator("dialog[open]").getByRole("button", { name: /Erase/ }).click();
  await expect
    .poll(async () => {
      const s = await stored(page);
      return (s.trips ?? []).length + (s.saved ?? []).length + (s.bookings ?? []).length;
    })
    .toBe(0);
});

test("sharing by link stays off until someone allows it", async ({ page }) => {
  await page.goto("/plan?q=3 days in Goa");
  await ready(page);
  await expect(page.getByRole("button", { name: "Stop" })).toHaveCount(0, { timeout: 20_000 });
  const id = (await stored(page)).trips[0].id;
  await page.goto(tripHref(id));
  await ready(page);
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByLabel("Trip link")).toHaveCount(0);
  await page.getByLabel(/Allow a share link/).check();
  await expect(page.getByLabel("Trip link")).toHaveValue(/\/trips\/shared#/);
});

test("reports and partner forms admit when nothing was sent", async ({ page }) => {
  await page.goto("/safety");
  await ready(page);
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(2);
  await page.getByLabel("What is it about?").selectOption({ index: 1 });
  await page.getByLabel("What happened?").fill("The room photos were from another place entirely.");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: /can't|not/i })
      .first(),
  ).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Keep a copy of what you wrote" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("avara-report.txt");
  await expect(page.locator("a[href='tel:112']")).toBeVisible();
});

test("help can be searched", async ({ page }) => {
  await page.goto("/help");
  await ready(page);
  await page.getByLabel("Search help").fill("hindi");
  await expect(page.locator("details")).toHaveCount(1);
  await expect(page.locator("details")).toHaveAttribute("open", "");
  await page.getByLabel("Search help").fill("zzzz");
  await expect(page.getByRole("heading", { name: "No answer for that one" })).toBeVisible();
});

/* Nobody without an account is ever sent elsewhere. tests/accounts/outside.spec.ts has the short list for people with one. */
test("nothing is requested from another company's server", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!["localhost", ""].includes(u.hostname) && !["data:", "blob:"].includes(u.protocol)) outside.push(r.url());
  });
  const routes = ["/", "/explore", "/plan?q=3 days in Goa", "/stays/coco-and-tide", "/my-trips", "/settings/account"];
  for (const route of [...routes, "/sign-in", "/sign-up", "/forgot-password", "/email-link"]) {
    await page.goto(route);
    await ready(page);
    await page.waitForTimeout(700);
  }
  expect(outside).toEqual([]);
});
