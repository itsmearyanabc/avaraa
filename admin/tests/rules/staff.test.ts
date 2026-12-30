/** Tries to break in, and to do things a colleague shouldn't, through the panel's own code and around it. */
import { assertFails, assertSucceeds, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
  type WriteBatch,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { staffMember } from "../../src/data/live";
import type { Role } from "../../src/data/types";
import { as, daysAgo, panel, preferences, put, ROLES, start, world } from "./setup";

const WHY = "They asked us to, by email";
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await start("demo-staff");
});
beforeEach(async () => {
  await env.clearFirestore();
  await put(env, world());
});
afterAll(() => env.cleanup());

/** A change sent together with a history line of our own making, the way someone would who skips the panel. */
function sendTogether(
  db: Firestore,
  line: { did: string; about: string; why?: string },
  path: string,
  data: Record<string, unknown>,
  also?: (batch: WriteBatch) => void,
) {
  const batch = writeBatch(db);
  batch.set(doc(db, "history/new"), {
    by: "owner",
    byName: "owner",
    aboutName: "",
    why: WHY,
    at: serverTimestamp(),
    ...line,
  });
  batch.set(doc(db, path), { ...data, change: "new" }, { merge: true });
  also?.(batch);
  return batch.commit();
}

/** Runs the same request as each role and says who got through. */
async function whoCan(ask: (role: Role) => Promise<unknown>) {
  const through: Role[] = [];
  for (const role of ROLES)
    await ask(role).then(
      () => through.push(role),
      (e: { code?: string }) => expect(e.code).toBe("permission-denied"),
    );
  return through;
}

describe("who gets in", () => {
  const everything = ["users", "businesses", "reports", "history", "admins", "openings"];
  test("a visitor who isn't signed in sees nothing", async () => {
    const db = env.unauthenticatedContext().firestore() as unknown as Firestore;
    for (const name of everything) await assertFails(getDocs(collection(db, name)));
  });
  test("a traveller sees nothing of the team's", async () => {
    for (const name of everything) await assertFails(getDocs(collection(as(env, "meera"), name)));
    await assertFails(panel(env, "meera").count("day:2026-12-30"));
    expect(await staffMember(as(env, "meera"), "meera")).toBeNull();
  });
  test("a traveller can't make themselves staff", async () => {
    await assertFails(
      setDoc(doc(as(env, "meera"), "admins/meera"), { name: "Meera", email: "m@example.com", role: "owner" }),
    );
    await assertFails(panel(env, "meera").setRole({ uid: "meera", name: "Meera", email: "m@example.com" }, "owner"));
  });
  test("an owner who signed in with a password is treated as a stranger", async () => {
    await assertFails(panel(env, "owner", "password").people("newest", ""));
    await assertFails(panel(env, "owner", "password").count("day:2026-12-30"));
    await assertSucceeds(panel(env, "owner").people("newest", ""));
  });
  test("someone who left the team is out at once", async () => {
    expect(await staffMember(as(env, "left"), "left")).toBeNull();
    await assertFails(panel(env, "left").people("newest", ""));
    await assertSucceeds(panel(env, "support").people("newest", ""));
    await panel(env, "owner").removeStaff("support");
    await assertFails(panel(env, "support").people("newest", ""));
  });
});

describe("what each role can see", () => {
  test("counts: everyone", async () => {
    expect(await whoCan((r) => panel(env, r).count("day:2026-12-30"))).toEqual(ROLES);
    expect(await whoCan((r) => panel(env, r).seenSince("2026-12-01"))).toEqual(ROLES);
  });
  test("people: owners and support", async () => {
    expect(await whoCan((r) => panel(env, r).people("newest", ""))).toEqual(["owner", "support"]);
    expect(await whoCan((r) => panel(env, r).people("newest", "mee"))).toEqual(["owner", "support"]);
    expect(await whoCan((r) => panel(env, r).person("meera"))).toEqual(["owner", "support"]);
  });
  test("businesses: owners and checkers", async () => {
    expect(await whoCan((r) => panel(env, r).businesses("waiting"))).toEqual(["owner", "checker"]);
    expect(await whoCan((r) => panel(env, r).business("ready"))).toEqual(["owner", "checker"]);
    expect(await whoCan((r) => panel(env, r).approvedIn("goa"))).toEqual(["owner", "checker"]);
  });
  test("reports and history: everyone but numbers", async () => {
    expect(await whoCan((r) => panel(env, r).reports("waiting"))).toEqual(["owner", "support", "checker"]);
    expect(await whoCan((r) => panel(env, r).history())).toEqual(["owner", "support", "checker"]);
  });
  test("the team list: owners", async () => {
    expect(await whoCan((r) => panel(env, r).staff())).toEqual(["owner"]);
  });
});

describe("private trips", () => {
  test("stay closed until someone writes down why, then open for them alone", async () => {
    expect(await whoCan((r) => panel(env, r).kept("meera"))).toEqual([]);
    expect(await whoCan((r) => getDocs(collection(as(env, r), "users/meera/trips")))).toEqual([]);
    expect(await whoCan((r) => panel(env, r).open("meera", WHY))).toEqual(["owner", "support"]);
    await env.clearFirestore();
    await put(env, world());
    await panel(env, "support").open("meera", WHY);
    expect((await panel(env, "support").kept("meera")).trips[0].notes).toEqual(["A private note"]);
    expect(await panel(env, "support").openUntil("meera")).toBeInstanceOf(Date);
    await assertFails(panel(env, "owner").kept("meera"));
    expect((await panel(env, "owner").history("meera")).items[0]).toMatchObject({ did: "person.open", why: WHY });
  });
  test("a reason of two letters isn't a reason", async () => {
    await assertFails(panel(env, "owner").open("meera", "ok"));
  });
  test("close again after an hour, and the hour can't be written in advance", async () => {
    await put(env, { "openings/owner_meera": { by: "owner", about: "meera", at: daysAgo(1 / 23) } });
    await assertFails(panel(env, "owner").kept("meera"));
    await put(env, { "openings/owner_meera": { by: "owner", about: "meera", at: daysAgo(1 / 25) } });
    await assertSucceeds(panel(env, "owner").kept("meera"));
    const open = (at: unknown) =>
      sendTogether(as(env, "owner"), { did: "person.open", about: "meera" }, "openings/owner_meera", {
        by: "owner",
        about: "meera",
        at,
      });
    await assertFails(open(daysAgo(-30)));
    await assertSucceeds(open(serverTimestamp()));
  });
});

describe("changes", () => {
  test("pausing: owners and support, always with a line in the history", async () => {
    expect(await whoCan((r) => panel(env, r).pausePerson("meera", true, WHY))).toEqual(["owner", "support"]);
    expect((await panel(env, "owner").person("meera"))?.paused).toBe(true);
    const lines = (await panel(env, "owner").history("meera")).items;
    expect(lines.map((l) => [l.byName, l.did, l.why])).toEqual([
      ["support", "person.pause", WHY],
      ["owner", "person.pause", WHY],
    ]);
  });
  test("a paused account can be read and emptied, but takes nothing new until the pause is lifted", async () => {
    const meera = as(env, "meera", "password"),
      saved = { v: 1, items: [], collections: [], outings: [] },
      shelve = () => setDoc(doc(meera, "users/meera/shelf/saved"), saved);
    await assertSucceeds(shelve());
    await panel(env, "support").pausePerson("meera", true, WHY);
    await assertFails(shelve());
    await assertFails(setDoc(doc(meera, "users/meera/shelf/preferences"), preferences(true)));
    await assertSucceeds(getDoc(doc(meera, "users/meera/trips/t1")));
    await assertSucceeds(deleteDoc(doc(meera, "users/meera/trips/t1")));
    await panel(env, "support").pausePerson("meera", false, WHY);
    await assertSucceeds(shelve());
  });
  test("deleting an account and opening it again doesn't lift a pause", async () => {
    const meera = as(env, "meera", "password"),
      open = () => {
        const both = writeBatch(meera);
        both.set(doc(meera, "users/meera"), { v: 1, createdAt: serverTimestamp(), terms: "2027-01" });
        both.set(doc(meera, "users/meera/consents/terms-2027-01"), {
          about: "terms",
          given: true,
          edition: "2027-01",
          at: serverTimestamp(),
        });
        return both.commit();
      };
    await panel(env, "support").pausePerson("meera", true, WHY);
    await assertFails(deleteDoc(doc(meera, "pauses/meera")));
    await assertSucceeds(deleteDoc(doc(meera, "users/meera")));
    await assertFails(open());
    await env.withSecurityRulesDisabled((c) => c.firestore().doc("pauses/meera").delete());
    await assertSucceeds(open());
  });
  test("a pause is never recorded in one place only", async () => {
    const db = as(env, "owner");
    await assertFails(setDoc(doc(db, "pauses/meera"), { at: serverTimestamp() }));
    await assertFails(sendTogether(db, { did: "person.pause", about: "meera" }, "users/meera", { paused: true }));
  });
  test("a pause without a reason, or without a history line, is refused", async () => {
    await assertFails(panel(env, "owner").pausePerson("meera", true, ""));
    const db = as(env, "owner");
    await assertFails(updateDoc(doc(db, "users/meera"), { paused: true }));
    await assertFails(updateDoc(doc(db, "users/meera"), { paused: true, change: "made-up" }));
  });
  test("an old history line can't be used twice, or for someone else", async () => {
    await panel(env, "owner").pausePerson("meera", true, WHY);
    const line = (await panel(env, "owner").history("meera")).items[0].id,
      db = as(env, "owner");
    await put(env, { "users/kabir": { name: "Kabir", email: "k@example.com" } });
    await assertFails(updateDoc(doc(db, "users/kabir"), { paused: true, change: line }));
    await assertFails(updateDoc(doc(db, "users/meera"), { paused: false, change: line }));
    // A new line in the same breath has to be about the same person, and about the same thing.
    const pause = { paused: true },
      outside = (batch: WriteBatch) => void batch.set(doc(db, "pauses/kabir"), { at: serverTimestamp() });
    await assertFails(sendTogether(db, { did: "person.pause", about: "meera" }, "users/kabir", pause, outside));
    await assertFails(sendTogether(db, { did: "business.approve", about: "kabir" }, "users/kabir", pause, outside));
    await assertSucceeds(sendTogether(db, { did: "person.pause", about: "kabir" }, "users/kabir", pause, outside));
  });
  test("nobody can edit a person's name or email, and nobody can pause themselves out of trouble", async () => {
    await assertFails(
      sendTogether(as(env, "owner"), { did: "person.pause", about: "meera" }, "users/meera", {
        email: "mine@example.com",
      }),
    );
    await put(env, { "users/support": { name: "support", email: "s@example.com", paused: true } });
    await assertFails(panel(env, "support").pausePerson("support", false, WHY));
  });
  test("the history can't be forged, edited or erased, not even by an owner", async () => {
    await panel(env, "support").pausePerson("meera", true, WHY);
    const id = (await panel(env, "owner").history()).items[0].id,
      db = as(env, "owner"),
      line = { byName: "owner", did: "x", about: "meera", aboutName: "", why: "", at: serverTimestamp() };
    await assertFails(updateDoc(doc(db, "history", id), { why: "Nothing happened" }));
    await assertFails(deleteDoc(doc(db, "history", id)));
    await assertFails(setDoc(doc(db, "history/a"), { ...line, by: "support" }));
    await assertFails(setDoc(doc(db, "history/b"), { ...line, by: "owner", byName: "support" }));
    await assertFails(setDoc(doc(db, "history/c"), { ...line, by: "owner", at: daysAgo(400) }));
    await assertSucceeds(setDoc(doc(db, "history/d"), { ...line, by: "owner" }));
  });
  test("a traveller's name can't get into the history, where it would outlive their account", async () => {
    const line = { by: "owner", byName: "owner", about: "meera", why: WHY, at: serverTimestamp() },
      write = (id: string, did: string, aboutName: string) =>
        setDoc(doc(as(env, "owner"), "history", id), { ...line, did, aboutName });
    await assertFails(write("a", "person.pause", "Meera"));
    await assertFails(write("b", "person.open", "Meera"));
    await assertSucceeds(write("c", "person.open", ""));
    await assertSucceeds(write("d", "business.check", "Half Done Homestay"));
  });
  test("the team: only owners, and never their own role", async () => {
    const kabir = { uid: "kabir", name: "Kabir", email: "k@example.com" };
    expect(await whoCan((r) => panel(env, r).setRole(kabir, "support"))).toEqual(["owner"]);
    await assertSucceeds(panel(env, "kabir").people("newest", ""));
    await assertFails(panel(env, "owner").setRole({ uid: "owner", name: "owner", email: "o@example.com" }, "numbers"));
    await assertFails(panel(env, "owner").removeStaff("owner"));
    await assertFails(deleteDoc(doc(as(env, "owner"), "admins/support")));
    await assertFails(panel(env, "owner").setRole(kabir, "boss" as Role));
  });
});

describe("businesses", () => {
  test("can't be approved until all four checks have passed", async () => {
    await assertFails(panel(env, "owner").decide("half", "approved", ""));
    await assertFails(panel(env, "checker").decide("half", "approved", ""));
    await panel(env, "checker").check("half", "safety", "passed", "Fire certificate in date until 2028");
    await assertSucceeds(panel(env, "checker").decide("half", "approved", ""));
    expect((await panel(env, "owner").business("half"))?.status).toBe("approved");
    expect(await panel(env, "owner").approvedIn("goa")).toBe(1);
  });
  test("checks and decisions: owners and checkers", async () => {
    expect(await whoCan((r) => panel(env, r).check("half", "safety", "problem", "Out of date"))).toEqual([
      "owner",
      "checker",
    ]);
    expect(await whoCan((r) => panel(env, r).decide("half", "declined", WHY))).toEqual(["owner", "checker"]);
  });
  test("being turned down or paused comes with a reason", async () => {
    await assertFails(panel(env, "checker").decide("half", "declined", ""));
    await assertFails(panel(env, "checker").decide("ready", "paused", "no"));
  });
  test("nobody checks their own business", async () => {
    await put(env, { "businesses/mine": { ...world()["businesses/half"], owner: "checker" } });
    await assertFails(panel(env, "checker").check("mine", "safety", "passed", ""));
    await assertSucceeds(panel(env, "owner").check("mine", "safety", "passed", ""));
  });
  test("checks can't be changed once a business is approved, and a name can't be changed at all", async () => {
    await panel(env, "checker").decide("ready", "approved", "");
    await assertFails(panel(env, "checker").check("ready", "safety", "problem", "Changed my mind"));
    await assertSucceeds(panel(env, "checker").decide("ready", "paused", "Certificate ran out in December"));
    await assertFails(updateDoc(doc(as(env, "owner"), "businesses/ready"), { name: "Mine now" }));
  });
});

describe("reports", () => {
  test("can be taken, answered and closed by everyone but numbers", async () => {
    expect(await whoCan((r) => panel(env, r).handleReport("r1", "take"))).toEqual(["owner", "support", "checker"]);
    await panel(env, "support").handleReport("r1", "answer");
    await panel(env, "support").handleReport("r1", "close", "Spoke to both. Listing corrected.");
    const report = await panel(env, "support").report("r1");
    expect(report).toMatchObject({ status: "closed", holder: "checker", outcome: "Spoke to both. Listing corrected." });
    expect(report?.answered).toBeInstanceOf(Date);
  });
  test("can't be closed without saying what happened, reopened, or reworded", async () => {
    await assertFails(panel(env, "support").handleReport("r1", "close", "done"));
    await assertFails(updateDoc(doc(as(env, "owner"), "reports/r1"), { details: "All fine" }));
    await panel(env, "support").handleReport("r1", "close", "Spoke to both. Listing corrected.");
    await assertFails(panel(env, "support").handleReport("r1", "take"));
  });
});

test("preferences are readable, and everything else someone keeps needs a reason first", async () => {
  expect((await panel(env, "support").person("meera"))?.likes).toEqual({
    city: "Pune",
    moods: ["beach", "food"],
    budget: 12000,
    language: "Hinglish",
  });
  const saved = (uid: string) => getDoc(doc(as(env, uid), "users/meera/shelf/saved"));
  await assertFails(saved("support"));
  await assertFails(getDoc(doc(as(env, "checker"), "users/meera/shelf/preferences")));
  await panel(env, "support").open("meera", WHY);
  expect((await panel(env, "support").kept("meera")).saved).toEqual([{ title: "Om Beach", kind: "experience" }]);
  await assertFails(saved("owner"));
  // Agreements are between that person and Avara.
  await assertFails(getDocs(collection(as(env, "owner"), "users/meera/consents")));
});

test("a traveller still reaches their own documents, and only those", async () => {
  await assertSucceeds(getDoc(doc(as(env, "meera"), "users/meera")));
  await assertSucceeds(getDocs(collection(as(env, "meera"), "users/meera/trips")));
  await assertFails(getDoc(doc(as(env, "kabir"), "users/meera")));
  await assertFails(getDocs(collection(as(env, "kabir"), "users/meera/activity")));
});
