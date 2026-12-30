import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp, writeBatch, type Firestore } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { dayOf } from "../../src/data/labels";
import { liveSource } from "../../src/data/live";
import { samplePeople } from "../../src/data/sample/people";
import { sampleBusinesses, sampleReports } from "../../src/data/sample/records";
import type { Role } from "../../src/data/types";

/** The rules as they are published, for the website and the panel together. */
export const rules = () => readFileSync("../firestore.rules", "utf8");

/** One copy of the database on this computer, with the real rules in front of it. */
export const start = (projectId: string) =>
  initializeTestEnvironment({ projectId, firestore: { rules: rules(), host: "127.0.0.1", port: 8180 } });

/** The database as one person sees it. */
export const as = (env: RulesTestEnvironment, uid: string, provider = "google.com" as "google.com" | "password") =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.com`,
      firebase: { sign_in_provider: provider, identities: {} },
    })
    .firestore() as unknown as Firestore;
/** The panel's own data layer, signed in as one colleague. */
export const panel = (env: RulesTestEnvironment, uid: string, provider?: "google.com" | "password") =>
  liveSource(as(env, uid, provider), { uid, name: uid });

/** Writes past the rules, the way the Firebase console does. */
export const put = (env: RulesTestEnvironment, docs: Record<string, object>) =>
  env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore,
      all = Object.entries(docs);
    for (let i = 0; i < all.length; i += 400) {
      const batch = writeBatch(db);
      for (const [path, data] of all.slice(i, i + 400)) batch.set(doc(db, path), data);
      await batch.commit();
    }
  });
export const putOne = (db: Firestore, path: string, data: object) => setDoc(doc(db, path), data);

/** The invented people, businesses and reports, written the way the website will write real ones. */
export async function seed(env: RulesTestEnvironment, now: Date, weeks: number[]) {
  const docs: Record<string, object> = {},
    at = (d: Date | null) => d && Timestamp.fromDate(d);
  for (const { person, activity } of samplePeople(now, dayOf(now), weeks)) {
    const { name, email, terms, joined, seen, likes, counted } = person;
    docs[`users/${person.uid}`] = { v: 1, terms, name, email, createdAt: at(joined), seenAt: at(seen) };
    docs[`users/${person.uid}/shelf/preferences`] = {
      prefs: { homeCity: likes!.city, moods: likes!.moods, tripBudget: likes!.budget, language: likes!.language },
      privacy: { analytics: counted },
    };
    for (const { id, ...rest } of activity) docs[`users/${person.uid}/activity/${id}`] = rest;
  }
  for (const { id, sent, ...rest } of sampleBusinesses(now)) docs[`businesses/${id}`] = { ...rest, sentAt: at(sent) };
  for (const { id, sent, answered, closed, holder, ...rest } of sampleReports(now))
    docs[`reports/${id}`] = {
      ...rest,
      sentAt: at(sent),
      answeredAt: at(answered),
      closedAt: at(closed),
      holderName: holder ?? null,
    };
  // Firestore has no word for "undefined".
  await put(env, JSON.parse(JSON.stringify(docs), revive));
}
const revive = (_: string, v: unknown) =>
  v && typeof v === "object" && "seconds" in v && "nanoseconds" in v
    ? new Timestamp(Number(v.seconds), Number(v.nanoseconds))
    : v;

export const ROLES: Role[] = ["owner", "support", "checker", "numbers"];
export const daysAgo = (n: number) => Timestamp.fromMillis(Date.now() - n * 86_400_000);
const passed = { state: "passed", note: "" };
export const ALL_PASSED = { registration: passed, place: passed, owner: passed, safety: passed };
/** Preferences the way the website stores them. */
export const preferences = (analytics: boolean) => ({
  v: 1,
  prefs: { homeCity: "Pune", moods: ["beach", "food"], tier: "mid", tripBudget: 12000, language: "Hinglish" },
  privacy: { personalise: true, shareTripsByLink: false, agencyContact: false, analytics, location: false },
  notifications: {},
});

/** Four colleagues, one traveller with a private trip, two businesses and a report. */
export const world = () => ({
  ...Object.fromEntries(
    ROLES.map((role) => [`admins/${role}`, { name: role, email: `${role}@example.com`, role, since: daysAgo(9) }]),
  ),
  "admins/left": { name: "left", email: "left@example.com", role: "none", since: daysAgo(90) },
  "users/meera": {
    v: 1,
    terms: "2026-12",
    name: "Meera",
    email: "meera@example.com",
    createdAt: daysAgo(20),
    seenAt: daysAgo(1),
  },
  "users/meera/trips/t1": { title: "Gokarna", days: [], notes: [{ id: "n", text: "A private note" }] },
  "users/meera/shelf/preferences": preferences(true),
  "users/meera/shelf/saved": { v: 1, items: [{ title: "Om Beach", kind: "experience" }], collections: [], outings: [] },
  "users/meera/activity/day_2026-12-30": { labels: ["day:2026-12-30"], day: "2026-12-30" },
  "businesses/ready": { name: "Ready", place: "goa", owner: "savio", status: "waiting", checks: ALL_PASSED },
  "businesses/half": {
    name: "Half",
    place: "goa",
    owner: "savio",
    status: "waiting",
    checks: { ...ALL_PASSED, safety: { state: "todo", note: "" } },
  },
  "reports/r1": {
    kind: "Something else",
    details: "It was not as described",
    contact: "",
    status: "new",
    sentAt: daysAgo(1),
  },
});
