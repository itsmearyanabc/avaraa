import { expect, type Page } from "@playwright/test";
import { EMULATORS, PROJECT } from "@/services/firebase/project";
import { ready } from "../e2e/helpers";

/* Everyone here is invented, and exists only in the emulators on this computer. */

export interface Person {
  name: string;
  email: string;
  password: string;
}
export const someone = (name = "Asha Test"): Person => ({
  name,
  email: `${crypto.randomUUID()}@example.com`,
  password: `a long password ${crypto.randomUUID()}`,
});

const AUTH = `http://${EMULATORS.host}:${EMULATORS.auth}`,
  DATABASE = `http://${EMULATORS.host}:${EMULATORS.firestore}`,
  USERS = `${DATABASE}/v1/projects/${PROJECT.projectId}/databases/(default)/documents/users`;
/** For cutting a page off from the database, and nothing else. */
export const ANY_DATA = `${DATABASE}/**`,
  WRITES = /documents:commit/;

/** Ask an emulator something as its owner, who can see everything. */
const ask = async (url: string, body?: object) => {
  const r = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer owner", "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  return r.status === 404 ? {} : r.json();
};
/** Firebase keeps to itself whether an address has an account, on any project made since 2023. The emulator has to be told. */
export const likeLive = () =>
  fetch(`${AUTH}/emulator/v1/projects/${PROJECT.projectId}/config`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ emailPrivacyConfig: { enableImprovedEmailPrivacy: true } }),
  });
/** A database value as it would be in JavaScript. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const plain = (v: any): any =>
  v.mapValue
    ? Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x)]))
    : v.arrayValue
      ? (v.arrayValue.values ?? []).map(plain)
      : "integerValue" in v
        ? Number(v.integerValue)
        : Object.values(v)[0];

/** Everything the database holds under someone's id, read around the app and its rules. */
export async function filed(id: string) {
  const list = async (path: string) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((await ask(`${USERS}/${id}/${path}?pageSize=300`)).documents ?? []).map((d: any) => plain({ mapValue: d })),
    [home, trips, shelf, consents, activity] = await Promise.all([
      ask(`${USERS}/${id}`),
      list("trips"),
      list("shelf"),
      list("consents"),
      list("activity"),
    ]);
  return {
    open: !!home.fields,
    trips,
    saved: shelf.find((s: object) => "items" in s)?.items ?? [],
    preferences: shelf.find((s: object) => "prefs" in s) ?? null,
    consents,
    activity,
    home: home.fields ? plain({ mapValue: home }) : null,
  };
}
/** What is really in someone's account. Null once nobody can sign in with that address. */
export async function inAccount(email: string) {
  const { users } = await ask(
    `${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT.projectId}/accounts:lookup`,
    {
      email: [email],
    },
  );
  const id: string | undefined = users?.[0]?.localId;
  return id ? { id, ...(await filed(id)) } : null;
}
export const titles = (trips: { title: string }[]) => trips.map((t) => t.title).sort();

/** The link in the last email of a kind that somebody was sent, opened the way ACCOUNTS.md sets it up. */
export async function mailed(email: string, kind: "PASSWORD_RESET" | "VERIFY_EMAIL") {
  const { oobCodes } = (await ask(`${AUTH}/emulator/v1/projects/${PROJECT.projectId}/oobCodes`)) as {
    oobCodes: { email: string; requestType: string; oobLink: string }[];
  };
  const last = oobCodes.filter((c) => c.email === email && c.requestType === kind).at(-1);
  return last ? `/email-link${new URL(last.oobLink).search}` : null;
}

export const submit = (page: Page) => page.locator("main form button[type=submit]");
/** What a form says when something went wrong. */
export const fault = (page: Page) => page.locator("main form").getByRole("alert");

export async function fillSignUp(page: Page, p: Person, bring = true) {
  await page.goto("/sign-up");
  await ready(page);
  await page.getByLabel("Name").fill(p.name);
  await page.getByLabel("Email").fill(p.email);
  await page.getByLabel("Password", { exact: true }).fill(p.password);
  await page.getByRole("checkbox", { name: /18 or over/ }).check();
  if (!bring) await page.getByRole("checkbox", { name: /Bring along/ }).uncheck();
  await submit(page).click();
}
export async function signUp(page: Page, p: Person, bring = true) {
  await fillSignUp(page, p, bring);
  await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
}
export async function fillSignIn(page: Page, p: Person, bring = true) {
  await page.goto("/sign-in");
  await ready(page);
  await page.getByLabel("Email").fill(p.email);
  await page.getByLabel("Password", { exact: true }).fill(p.password);
  if (!bring) await page.getByRole("checkbox", { name: /Bring along/ }).uncheck();
  await submit(page).click();
}
export async function signIn(page: Page, p: Person, bring = true) {
  await fillSignIn(page, p, bring);
  await expect(page).toHaveURL(/\/my-trips$/, { timeout: 15_000 });
}
/** Signs out, agreeing to whatever it says will be cleared from this browser. */
export async function signOut(page: Page) {
  await page.goto("/settings/account");
  await ready(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  const sure = page.locator("dialog[open]").getByRole("button", { name: "Sign out", exact: true }),
    out = page.getByRole("heading", { name: "You’re not signed in" });
  await expect(sure.or(out)).toBeVisible();
  if (await sure.isVisible()) await sure.click();
  await expect(out).toBeVisible();
}
/** Open My Trips and wait until the account has everything. */
export async function allSaved(page: Page) {
  if (!/\/my-trips$/.test(page.url())) {
    await page.goto("/my-trips");
    await ready(page);
  }
  await expect(page.getByText("Saved to your account")).toBeVisible({ timeout: 20_000 });
}
/** Write a note on a trip's own page. */
export async function addNote(page: Page, text: string) {
  await page.getByLabel("Add a note").fill(text);
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText(text)).toBeVisible();
}

/**
 * Keep the browser from fetching the code that saves, as a connection that drops at the wrong moment would. Everything else
 * still arrives. Returns a way to let it through again.
 */
export async function withoutSaving(page: Page) {
  let cut = true;
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const r = await route.fetch().catch(() => null),
      body = await r?.text().catch(() => null);
    // The page has moved on, and nobody is waiting for this file any more.
    if (!r || body == null) return route.abort().catch(() => {});
    return cut && body.includes("Saving to the account:") ? route.abort() : route.fulfill({ response: r, body });
  });
  return () => {
    cut = false;
  };
}
/** Take an account away from outside, as a slip in Firebase's console would. The sign-in stays, and so does the old agreement. */
export async function hollowOut(email: string) {
  const { id, trips } = (await inAccount(email))!;
  for (const path of [...trips.map((t: { id: string }) => `/trips/${t.id}`), "/shelf/saved", "/shelf/preferences", ""])
    await fetch(`${USERS}/${id}${path}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
}

/** Google's window, as the emulator imitates it. */
export async function continueWithGoogle(page: Page, p: Person, button: string | RegExp = /with Google/) {
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: button, exact: true }).click(),
  ]);
  const known = popup.locator("#accounts-list li", { hasText: p.email }),
    fresh = popup.locator("#add-account-button");
  // The window listens for clicks only once it has finished loading.
  await popup.waitForLoadState();
  await expect(fresh).toBeVisible({ timeout: 15_000 });
  if (await known.isVisible()) return known.click();
  await fresh.click();
  await popup.locator("#email-input").fill(p.email);
  await popup.locator("#display-name-input").fill(p.name);
  await popup.locator("#sign-in").click();
}
/** Even the imitation loads Google's own script first, so those tests need the internet. */
export const googleAnswers = () =>
  fetch("https://apis.google.com/js/api.js", { method: "HEAD", signal: AbortSignal.timeout(5_000) }).then(
    (r) => r.ok,
    () => false,
  );
