/** What the website may write down about a visit, and everything someone could try in order to be counted twice. */
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc, type Firestore } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addDays, dayOf, stepDoc, tripDoc, visitDocs, type ActivityDoc, type TripOutline } from "../../src/data/labels";
import { as, daysAgo, panel, preferences, put, start, world } from "./setup";

let env: RulesTestEnvironment, meera: Firestore;
const today = dayOf(new Date()),
  joined = addDays(today, -20);
beforeAll(async () => {
  env = await start("demo-visits");
});
beforeEach(async () => {
  await env.clearFirestore();
  await put(env, world());
  meera = as(env, "meera", "password");
});
afterAll(() => env.cleanup());

const write = (db: Firestore, { id, ...data }: ActivityDoc, uid = "meera") =>
    setDoc(doc(db, "users", uid, "activity", id), data),
  plan = (more: Partial<TripOutline> = {}): TripOutline => ({
    id: "t1",
    places: ["goa", "gokarna"],
    start: addDays(today, 9),
    nights: 3,
    people: 2,
    with: "Friends",
    happened: false,
    ...more,
  });

describe("a visit", () => {
  test("is written down once a day, and a second visit changes nothing", async () => {
    for (let i = 0; i < 2; i++) for (const mark of visitDocs(today, joined)) await assertSucceeds(write(meera, mark));
    const owner = panel(env, "owner");
    expect(await owner.count(`day:${today}`)).toBe(1);
    expect(await owner.count("counted")).toBe(1);
    expect(await owner.seenSince(today)).toBe(1);
  });
  test("can't be put on another day, or carry labels of its own", async () => {
    for (const day of [addDays(today, -1), addDays(today, 1)])
      for (const mark of visitDocs(day, joined).filter((d) => d.id.startsWith("day") || d.id === "last"))
        await assertFails(write(meera, mark));
    const [day] = visitDocs(today, joined);
    await assertFails(write(meera, { ...day, id: "day_extra" }));
    await assertFails(write(meera, { ...day, labels: [...day.labels, `day:${addDays(today, -1)}`] }));
    await assertFails(write(meera, { ...day, labels: ["went"] }));
    for (const mark of visitDocs(today, joined)) await assertFails(write(meera, { ...mark, day: addDays(today, -1) }));
  });
  test("can't claim to have joined in another week", async () => {
    for (const mark of visitDocs(today, addDays(joined, -14)).filter((d) => d.labels.length > 1))
      await assertFails(write(meera, mark));
  });
  test("isn't written for someone who hasn't said yes, or has changed their mind", async () => {
    await put(env, { "users/meera/shelf/preferences": preferences(false) });
    for (const mark of visitDocs(today, joined)) await assertFails(write(meera, mark));
    await assertFails(write(meera, stepDoc("save", today, joined)));
    await assertFails(write(meera, tripDoc(plan(), today)));
    // Only the account itself is counted.
    await assertSucceeds(write(meera, stepDoc("join", joined, joined)));
    await put(env, { "users/kabir": { v: 1, terms: "2026-12", createdAt: daysAgo(20) } });
    for (const mark of visitDocs(today, joined)) await assertFails(write(as(env, "kabir"), mark, "kabir"));
  });
  test("can't be written for someone else, and can be taken back", async () => {
    const [day] = visitDocs(today, joined);
    await assertFails(write(as(env, "kabir"), day));
    await assertSucceeds(write(meera, day));
    await assertFails(deleteDoc(doc(as(env, "kabir"), "users/meera/activity", day.id)));
    await assertSucceeds(deleteDoc(doc(meera, "users/meera/activity", day.id)));
  });
});

describe("a first time", () => {
  test("is written once", async () => {
    for (const step of ["save", "plan", "went"] as const) {
      await assertSucceeds(write(meera, stepDoc(step, today, joined)));
      await assertFails(write(meera, stepDoc(step, today, joined)));
    }
  });
  test("says whether the first plan came within a week of joining", async () => {
    await put(env, { "users/meera": { ...world()["users/meera"], createdAt: daysAgo(7) } });
    await assertFails(write(meera, stepDoc("plan", today, joined)));
    const soon = stepDoc("plan", today, addDays(today, -7));
    expect(soon.labels).toContain("soon");
    await assertSucceeds(write(meera, soon));
  });
  test("can't be a made-up step, or an account made on another day", async () => {
    await assertFails(write(meera, { ...stepDoc("save", today, joined), id: "step_paid" }));
    await assertFails(write(meera, { ...stepDoc("save", today, joined), labels: ["went", "went"] }));
    const save = stepDoc("save", today, joined);
    await assertFails(
      write(meera, { ...save, id: "step_paid", labels: save.labels.map((l) => l.replace("save", "paid")) }),
    );
    await assertFails(write(meera, stepDoc("join", today, today)));
    await assertFails(write(meera, { ...stepDoc("join", joined, joined), day: today }));
  });
});

describe("a plan", () => {
  test("leaves an outline that follows the plan, and says when the trip has happened", async () => {
    await assertSucceeds(write(meera, tripDoc(plan(), today)));
    await assertSucceeds(write(meera, tripDoc(plan({ places: ["hampi"] }), today)));
    await assertSucceeds(write(meera, tripDoc(plan({ start: null }), today)));
    const over = tripDoc(plan({ start: addDays(today, -4), happened: true }), today);
    expect(over.labels.at(-1)).toMatch(/^happened:/);
    await assertSucceeds(write(meera, over));
  });
  test("keeps the day it was made", async () => {
    await assertFails(write(meera, tripDoc(plan(), addDays(today, -40))));
    const old = tripDoc(plan(), addDays(today, -40));
    await put(env, { [`users/meera/activity/${old.id}`]: { labels: old.labels, day: old.day, trip: old.trip } });
    await assertFails(write(meera, tripDoc(plan({ happened: true, start: addDays(today, -9) }), today)));
    await assertSucceeds(write(meera, tripDoc(plan({ happened: true, start: addDays(today, -9) }), old.day)));
  });
  test("can't carry a note, a title, or labels that don't belong to it", async () => {
    const mark = tripDoc(plan(), today);
    await assertFails(
      write(meera, { ...mark, trip: { ...plan(), title: "Bike trip, don't tell Mum" } as TripOutline }),
    );
    await assertFails(write(meera, { ...mark, labels: [...mark.labels, "went"] }));
    await assertFails(write(meera, { ...mark, labels: [...mark.labels, "happened:2026-12-28"] }));
    await assertFails(write(meera, { ...mark, id: "trip_other" }));
  });
});

describe("the account", () => {
  const visit = (more: object) =>
    updateDoc(doc(meera, "users/meera"), {
      name: "Meera K",
      email: "meera@example.com",
      seenAt: serverTimestamp(),
      ...more,
    });
  test("copies the name and the address someone really signed in with", async () => {
    await assertSucceeds(visit({}));
    expect(await panel(env, "support").person("meera")).toMatchObject({ name: "Meera K", counted: true });
    await assertFails(visit({ email: "ceo@example.com" }));
    await assertFails(visit({ seenAt: daysAgo(400) }));
    await assertFails(visit({ createdAt: serverTimestamp() }));
  });
  test("can't lift its own pause", async () => {
    await panel(env, "support").pausePerson("meera", true, "Sent adverts to strangers");
    await assertSucceeds(visit({}));
    await assertFails(visit({ paused: false }));
    expect((await panel(env, "support").person("meera"))?.paused).toBe(true);
  });
});
