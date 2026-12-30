import { expect, test, type Page } from "@playwright/test";
import { dayOf, monthOf, weekOf } from "@/lib/visits";
import { useUsedBrowser } from "../e2e/fixture";
import { ready, stored } from "../e2e/helpers";
import { allSaved, filed, inAccount, signIn, signOut, signUp, someone, submit } from "./people";

const ids = async (email: string) =>
  (await inAccount(email))!.activity.map((d: { labels: string[] }) => d.labels[0]).sort();
const eventually = (what: () => Promise<unknown>) => expect.poll(what, { timeout: 20_000 });
const count = (page: Page) => page.getByRole("checkbox", { name: /Count my visits/ });

test("someone who doesn't tick the box is findable, and isn't counted", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await page.goto("/sign-up");
  await ready(page);
  await expect(count(page)).not.toBeChecked();
  await signUp(page, asha);
  await allSaved(page);
  await eventually(() => ids(asha.email)).toEqual(["join"]);
  const { home, preferences } = (await inAccount(asha.email))!;
  expect(home).toMatchObject({ name: asha.name, email: asha.email });
  expect(home.seenAt).toBeTruthy();
  expect(preferences?.privacy.analytics ?? false).toBe(false);
});

test("saying yes counts the visit, and switching it off deletes the notes", async ({ page }) => {
  const asha = someone(),
    today = dayOf(new Date());
  await useUsedBrowser(page);
  await page.goto("/sign-up");
  await ready(page);
  await page.getByLabel("Name").fill(asha.name);
  await page.getByLabel("Email").fill(asha.email);
  await page.getByLabel("Password", { exact: true }).fill(asha.password);
  await page.getByRole("checkbox", { name: /18 or over/ }).check();
  await count(page).check();
  await submit(page).click();
  await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
  await allSaved(page);
  await eventually(() => ids(asha.email)).toEqual(
    expect.arrayContaining([
      "join",
      "counted",
      `day:${today}`,
      `week:${weekOf(today)}`,
      `month:${monthOf(today)}`,
      "save",
      "plan",
      "trip",
    ]),
  );
  const { id, activity, consents, trips } = (await inAccount(asha.email))!;
  expect(consents.some((c: { about: string; given: boolean }) => c.about === "analytics" && c.given)).toBe(true);
  for (const { title } of trips) expect(JSON.stringify(activity)).not.toContain(title);

  await page.goto("/settings/privacy");
  await ready(page);
  await page.getByLabel(/Count my visits/).uncheck();
  await eventually(async () => (await filed(id)).activity.map((d: { labels: string[] }) => d.labels[0])).toEqual([
    "join",
  ]);
});

test("a yes left behind in a browser never answers for someone else", async ({ page }) => {
  const asha = someone(),
    ravi = someone("Ravi Test");
  await signUp(page, asha);
  await allSaved(page);
  await signOut(page);
  await page.goto("/settings/privacy");
  await ready(page);
  await page.getByLabel(/Count my visits/).check();
  await signIn(page, asha);
  await allSaved(page);
  expect((await stored(page)).privacy.analytics).toBe(false);
  await signOut(page);
  await page.goto("/settings/privacy");
  await ready(page);
  await page.getByLabel(/Count my visits/).check();
  await signUp(page, ravi);
  await allSaved(page);
  expect((await stored(page)).privacy.analytics).toBe(false);
});

test("a paused account says so, and keeps what it had", async ({ page }) => {
  const asha = someone();
  await useUsedBrowser(page);
  await signUp(page, asha);
  await allSaved(page);
  const { id, trips } = (await inAccount(asha.email))!;
  await fetch(
    `http://127.0.0.1:8080/v1/projects/demo-avara/databases/(default)/documents/users/${id}?updateMask.fieldPaths=paused`,
    {
      method: "PATCH",
      headers: { Authorization: "Bearer owner", "content-type": "application/json" },
      body: JSON.stringify({ fields: { paused: { booleanValue: true } } }),
    },
  );
  await page.goto("/my-trips");
  await ready(page);
  await expect(page.getByText("Our team has paused your account")).toBeVisible({ timeout: 20_000 });
  expect((await filed(id)).trips).toHaveLength(trips.length);
});
