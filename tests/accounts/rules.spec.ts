import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { expect, test } from "@playwright/test";
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { DEFAULTS } from "@/data/defaults";
import { destinations } from "@/data/destinations";
import { EDITION } from "@/data/legal";
import { uid } from "@/lib/format";
import { generateTrip } from "@/lib/planner/generate";
import { packTrip, unpackTrip } from "@/lib/share";
import { EMULATORS } from "@/services/firebase/project";
import { pack, readTrip } from "@/services/firebase/shapes";
import type { Trip } from "@/types";

/*
 * firestore.rules is the only thing standing between one person's trips and everybody else, so these go straight at the
 * database, around the app. They run against the emulator, which loads the same file that gets published.
 */
type Env = Awaited<ReturnType<typeof initializeTestEnvironment>>;
let env: Env;
test.beforeAll(async () => {
  // Being refused is the point here, so there is no need to hear about it every time.
  setLogLevel("silent");
  env = await initializeTestEnvironment({
    projectId: "demo-avara",
    firestore: { host: EMULATORS.host, port: EMULATORS.firestore },
  });
});
test.afterAll(() => env.cleanup());

const someone = () => `person-${crypto.randomUUID()}`;
/** The database as one person sees it, or as a visitor who isn't signed in. */
const as = (who?: string) =>
  (who ? env.authenticatedContext(who) : env.unauthenticatedContext()).firestore() as unknown as Firestore;
const terms = (over = {}) => ({ about: "terms", given: true, edition: EDITION, at: serverTimestamp(), ...over });
const account = (over = {}) => ({ v: 1, createdAt: serverTimestamp(), terms: EDITION, ...over });
/** Send several writes as one step. */
function together(db: Firestore, ...writes: [path: string, data: object | null][]) {
  const all = writeBatch(db);
  for (const [path, data] of writes) {
    if (data) all.set(doc(db, path), data);
    else all.delete(doc(db, path));
  }
  return all.commit();
}
async function opened(who = someone()) {
  const db = as(who),
    home = `users/${who}`;
  await together(db, [home, account()], [`${home}/consents/terms-${EDITION}`, terms()]);
  return { who, db, home };
}
const goa = (over: object = {}) =>
  ({ ...generateTrip({ destinations: ["goa"], days: 2 }), id: "goa", ...over }) as Trip;
const saved = (over: object = {}) => ({ v: 1, items: [], collections: [], outings: [], ...over });

test("an account opens only together with a record of the terms agreed to", async () => {
  const who = someone(),
    db = as(who),
    home = `users/${who}`,
    record = `${home}/consents/terms-${EDITION}`;
  await assertFails(together(db, [home, account()]));
  await assertFails(together(db, [record, terms()]));
  await assertFails(together(db, [home, account({ terms: "2020-01" })], [record, terms()]));
  await assertFails(together(db, [home, account({ createdAt: Timestamp.fromMillis(0) })], [record, terms()]));
  await assertFails(together(db, [home, account({ admin: true })], [record, terms()]));
  await assertFails(together(db, [home, account({ v: 2 })], [record, terms()]));
  await assertFails(together(as(someone()), [home, account()], [record, terms()]));
  await assertFails(together(as(), [home, account()], [record, terms()]));
  await assertSucceeds(together(db, [home, account()], [record, terms()]));
  // Open once is open for good. Nothing about it can be changed afterwards.
  await assertFails(together(db, [home, account()], [record, terms()]));
  await assertFails(updateDoc(doc(db, home), { terms: "2030-01" }));
});

test("nobody else can see or touch anything in an account", async () => {
  const mine = await opened();
  await setDoc(doc(mine.db, `${mine.home}/trips/goa`), pack(goa()));
  await setDoc(doc(mine.db, `${mine.home}/shelf/saved`), saved());
  await setDoc(doc(mine.db, `${mine.home}/shelf/preferences`), pack(DEFAULTS));
  const documents = [
    mine.home,
    `${mine.home}/trips/goa`,
    `${mine.home}/shelf/saved`,
    `${mine.home}/shelf/preferences`,
    `${mine.home}/consents/terms-${EDITION}`,
  ];
  const other = (await opened()).db;
  for (const db of [other, as()]) {
    for (const path of documents) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(deleteDoc(doc(db, path)));
    }
    for (const list of ["trips", "shelf", "consents"])
      await assertFails(getDocs(collection(db, `${mine.home}/${list}`)));
    await assertFails(setDoc(doc(db, `${mine.home}/trips/goa`), pack(goa({ title: "Not yours" }))));
    await assertFails(setDoc(doc(db, `${mine.home}/trips/new`), pack(goa({ id: "new" }))));
    await assertFails(setDoc(doc(db, `${mine.home}/shelf/saved`), saved()));
    await assertFails(setDoc(doc(db, `${mine.home}/consents/x`), terms({ about: "analytics" })));
  }
  for (const path of documents) await assertSucceeds(getDoc(doc(mine.db, path)));
});

test("nobody can go looking across accounts", async () => {
  const { db } = await opened();
  for (const me of [db, as()]) {
    await assertFails(getDocs(collection(me, "users")));
    for (const list of ["trips", "shelf", "consents"]) await assertFails(getDocs(collectionGroup(me, list)));
  }
});

test("there is nowhere else to put things", async () => {
  const { db, home } = await opened();
  for (const path of ["notes/a", "users-of-mine/a", `${home}/secrets/a`, `${home}/trips/goa/days/a`, `${home}/shelf/a`])
    await assertFails(setDoc(doc(db, path), saved()));
  await assertFails(getDoc(doc(db, "notes/a")));
});

test("nothing can be saved before an account is open, or after it has been deleted", async () => {
  const who = someone(),
    db = as(who),
    home = `users/${who}`;
  const tryAll = async (check: typeof assertFails | typeof assertSucceeds) => {
    await check(setDoc(doc(db, `${home}/trips/goa`), pack(goa())));
    await check(setDoc(doc(db, `${home}/shelf/saved`), saved()));
    await check(setDoc(doc(db, `${home}/shelf/preferences`), pack(DEFAULTS)));
    await check(setDoc(doc(db, `${home}/consents/a`), terms({ about: "analytics" })));
  };
  await tryAll(assertFails);
  await opened(who);
  await tryAll(assertSucceeds);
  await deleteDoc(doc(db, home));
  for (const path of ["trips/goa", "shelf/saved", "shelf/preferences"])
    await assertSucceeds(deleteDoc(doc(db, `${home}/${path}`)));
  await tryAll(assertFails);
});

test("every kind of trip the app can make fits, and comes back the same", async () => {
  const { db, home } = await opened();
  const trips = [
    ...destinations.flatMap((d) => [1, 4].map((days) => generateTrip({ destinations: [d.slug], days }))),
    ...(["solo", "couple", "friends", "family", "group", "agency", "surprise"] as const).map((type) =>
      generateTrip({ destinations: ["goa"], type, travellers: 3 }),
    ),
    ...(["budget", "mid", "comfort"] as const).map((tier) => generateTrip({ destinations: ["hampi"], tier })),
    generateTrip({
      destinations: ["manali", "kasol", "ladakh"],
      days: 31,
      travellers: 20,
      budget: 500_000,
      startDate: "2027-05-01",
    }),
  ];
  const at = new Date().toISOString(),
    lived = generateTrip({ destinations: ["udaipur"], days: 3 });
  trips.push(
    {
      ...lived,
      status: "completed",
      shared: true,
      notes: [{ id: "n", text: "मौसम अच्छा था 🌧", at }],
      packed: ["socks", "torch"],
    },
    (await unpackTrip(await packTrip(lived)))!,
    { ...lived, id: uid("trip"), title: "x".repeat(300) },
  );
  const all = writeBatch(db);
  for (const t of trips) all.set(doc(db, `${home}/trips/${t.id}`), pack(t));
  await assertSucceeds(all.commit());

  const back = (await getDocs(collection(db, `${home}/trips`))).docs.map((d) => readTrip(d.data())),
    byId = (a: Trip, b: Trip) => (a.id < b.id ? -1 : 1);
  expect(back.sort(byId)).toEqual(trips.sort(byId));
});

test("what is left of a half-deleted account still belongs to one person", async () => {
  const { who, db, home } = await opened(),
    record = `${home}/consents/terms-${EDITION}`;
  await deleteDoc(doc(db, home));
  for (const other of [as(someone()), as()]) {
    await assertFails(setDoc(doc(other, home), account()));
    await assertFails(deleteDoc(doc(other, record)));
    await assertFails(getDoc(doc(other, record)));
  }
  // An agreement is never written over, so the old one goes before the same person starts again.
  const again = () => together(as(who), [home, account()], [record, terms()]);
  await assertFails(again());
  await assertSucceeds(deleteDoc(doc(as(who), record)));
  await assertSucceeds(again());
});

test("a trip that has gone wrong is turned away", async () => {
  const { db, home } = await opened(),
    put = (over: object, id = "goa") => setDoc(doc(db, `${home}/trips/${id}`), { ...pack(goa()), ...over });
  await assertSucceeds(put({}));
  await assertFails(put({}, "hampi"));
  await assertFails(put({ v: 2 }));
  await assertFails(put({ extra: true }));
  await assertFails(put({ title: "x".repeat(301) }));
  // Lists, maps and text all have a size, so the right size isn't enough. It has to be the right kind of thing.
  for (const wrong of [
    { title: 5 },
    { title: ["Goa"] },
    { destinations: "goa" },
    { notes: "none" },
    { notes: {} },
    { packed: "socks" },
  ])
    await assertFails(put(wrong));
  await assertFails(put({ days: [] }));
  await assertFails(put({ days: Array(367).fill({}) }));
  await assertFails(put({ days: "none" }));
  await assertFails(put({ destinations: [] }));
  await assertFails(put({ notes: Array(1001).fill("") }));
  await assertFails(put({ packed: Array(1001).fill("") }));
  await assertFails(put({ status: "booked" }));
  await assertFails(put({ updatedAt: serverTimestamp() }));
  // The same goes for changing one that is already there.
  await assertFails(updateDoc(doc(db, `${home}/trips/goa`), { status: "booked" }));
  await assertFails(updateDoc(doc(db, `${home}/trips/goa`), { id: "hampi" }));
});

test("the shelf takes what belongs on it, up to a limit", async () => {
  const { db, home } = await opened(),
    put = (name: string, data: object) => setDoc(doc(db, `${home}/shelf/${name}`), data);
  await assertSucceeds(put("saved", saved({ items: Array(5000).fill("a"), collections: Array(500).fill("a") })));
  await assertFails(put("saved", saved({ items: Array(5001).fill("a") })));
  await assertFails(put("saved", saved({ collections: Array(501).fill("a") })));
  await assertFails(put("saved", saved({ outings: Array(2001).fill("a") })));
  for (const wrong of [{ items: "goa" }, { items: {} }, { collections: "Someday" }, { outings: "none" }])
    await assertFails(put("saved", saved(wrong)));
  await assertFails(put("saved", saved({ v: 2 })));
  await assertFails(put("saved", saved({ extra: true })));
  await assertFails(put("saved", pack(DEFAULTS)));
  await assertSucceeds(put("preferences", pack(DEFAULTS)));
  await assertFails(put("preferences", saved()));
  await assertFails(put("preferences", { ...pack(DEFAULTS), extra: true }));
  for (const part of ["prefs", "privacy", "notifications"])
    for (const wrong of ["all", ["all"]]) await assertFails(put("preferences", { ...pack(DEFAULTS), [part]: wrong }));
});

test("a record of consent can't be backdated, edited or quietly removed", async () => {
  const { db, home } = await opened(),
    at = (id: string) => doc(db, `${home}/consents/${id}`);
  await assertSucceeds(setDoc(at("a"), terms({ about: "location" })));
  await assertFails(setDoc(at("a"), terms({ about: "location", given: false })));
  await assertFails(updateDoc(at("a"), { given: false }));
  await assertFails(deleteDoc(at("a")));
  await assertFails(setDoc(at("b"), terms({ about: "location", at: Timestamp.fromMillis(0) })));
  await assertFails(setDoc(at("b"), terms({ about: "anything" })));
  await assertFails(setDoc(at("b"), terms({ about: "location", given: "yes" })));
  await assertFails(setDoc(at("b"), terms({ about: "location", why: "because" })));
  await assertFails(setDoc(at("b"), terms({ about: "location", edition: "x".repeat(41) })));
  await assertFails(setDoc(at("b"), terms({ about: "location", edition: [EDITION] })));
  // Agreeing to the terms is always filed under the edition it was for, so there is one record of each.
  await assertFails(setDoc(at("b"), terms()));
  await assertFails(setDoc(at("terms-2030-01"), terms()));
  await assertSucceeds(setDoc(at("terms-2030-01"), terms({ edition: "2030-01" })));
});

test("deleting an account takes its records with it, however many there are", async () => {
  const { db, home } = await opened();
  const many = Array.from({ length: 399 }, (_, i) => `${home}/consents/c${i}`);
  await together(db, ...many.map((path): [string, object] => [path, terms({ about: "location" })]));
  await assertFails(together(db, ...many.map((path): [string, null] => [path, null])));
  const records = [...many, `${home}/consents/terms-${EDITION}`];
  await assertSucceeds(together(db, [home, null], ...records.map((path): [string, null] => [path, null])));
  expect((await getDocs(collection(db, `${home}/consents`))).size).toBe(0);
  expect((await getDoc(doc(db, home))).exists()).toBe(false);
  // The same person can start again.
  await assertSucceeds(together(db, [home, account()], [`${home}/consents/terms-${EDITION}`, terms()]));
});
