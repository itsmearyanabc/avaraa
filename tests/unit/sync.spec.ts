import { expect, test } from "@playwright/test";
import { START, type AvaraState } from "@/store";
import type { AvaraApi } from "@/services";
import { DEFAULTS } from "@/data/defaults";
import { generateTrip } from "@/lib/planner/generate";
import type { Result, Settings, Shelf, Trip, User } from "@/types";
import { dice } from "./dice";

/*
 * The real store and the real sync engine, against an account that fails at random: before a change arrives, or after it has
 * been written but before anyone hears back. The promise being tested is that nobody ever loses work.
 */
const asha: User = { id: "asha", name: "Asha", email: "asha@example.com", provenance: "live" };
const NO: Result<never> = { ok: false, code: "network", message: "" };
const copy = <T>(x: T): T => structuredClone(x);

function cloud(roll: (n: number) => number) {
  const trips = new Map<string, Trip>();
  const held: { shelf: Shelf | null; settings: Settings | null } = { shelf: null, settings: null };
  const it = {
    trips,
    held,
    since: "2026-01-01T00:00:00.000Z" as string | null,
    /** How often something goes wrong, out of 100. */
    trouble: 0,
    writes: 0,
    unread: [] as string[],
  };
  const bad = () => roll(100) < it.trouble;
  /** Give other devices a turn. */
  const wait = async () => {
    for (let n = roll(6); n >= 0; n--) await null;
  };
  async function change<T extends object>(
    edit: (now: T | null) => T | null,
    get: () => T | null,
    put: (x: T | null) => void,
  ): Promise<Result<T | null>> {
    await wait();
    if (bad()) return NO;
    // Two devices at the same moment: the first try is thrown away and made again with what is there by then.
    if (roll(4) === 0) {
      edit(copy(get()));
      await wait();
    }
    const now = copy(get()),
      next = edit(now);
    if (next !== now) {
      it.writes++;
      put(copy(next));
    }
    await wait();
    return bad() ? NO : { ok: true, data: next };
  }
  const read = async <T>(get: () => T): Promise<Result<T>> => {
    await wait();
    return bad() ? NO : { ok: true, data: copy(get()) };
  };
  const api: Pick<AvaraApi, "account" | "trips" | "shelf" | "settings"> = {
    account: {
      opened: () => read(() => (it.since ? { since: it.since } : null)),
      open: async () => NO,
      details: async () => NO,
      consents: async () => NO,
      visit: async () => NO,
      visits: async () => NO,
      remove: async () => NO,
      abandon: async () => NO,
    },
    trips: {
      list: () => read(() => ({ trips: [...trips.values()], unread: it.unread })),
      update: (_who, id, edit) =>
        change(
          edit,
          () => trips.get(id) ?? null,
          (t) => void (t ? trips.set(id, t) : trips.delete(id)),
        ),
    },
    shelf: {
      get: () => read(() => held.shelf),
      update: (_who, edit) =>
        change(
          edit,
          () => held.shelf,
          (x) => void (held.shelf = x),
        ),
    },
    settings: {
      get: () => read(() => held.settings),
      update: (_who, edit) =>
        change(
          edit,
          () => held.settings,
          (x) => void (held.settings = x),
        ),
    },
  };
  return Object.assign(it, { api });
}
type Cloud = ReturnType<typeof cloud>;

/** One browser, with its own storage and its own copy of the app. */
function browser(account: Cloud, session: { user: User | null } = { user: asha }) {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
  /** Open the app, as a new page would. */
  function open() {
    Object.assign(globalThis, { localStorage: storage });
    for (const file of Object.keys(require.cache)) if (/\/src\/store\//.test(file)) delete require.cache[file];
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { useAvara } = require("@/store") as typeof import("@/store"),
      sync = require("@/store/sync") as typeof import("@/store/sync"),
      { api } = require("@/services") as typeof import("@/services");
    /* eslint-enable @typescript-eslint/no-require-imports */
    Object.assign(api, account.api);
    api.auth.current = async () => ({ ok: true, data: session.user });
    api.auth.watch = () => () => {};
    api.auth.signOut = async () => ({ ok: true, data: null });
    void useAvara.persist.rehydrate();
    return { useAvara, sync };
  }
  let app = open(),
    stop = () => {};
  return {
    get state(): AvaraState {
      return app.useAvara.getState();
    },
    set: (x: Partial<AvaraState>) => app.useAvara.setState(x),
    kept,
    join(bring = true) {
      app.useAvara.getState().join(asha, account.since!, bring);
    },
    start() {
      stop();
      stop = app.sync.start(asha.id);
    },
    check: () => app.sync.check(),
    signOut: (anyway?: boolean) => app.sync.signOut(anyway),
    remove: () => app.sync.removeAccount(asha.id),
    /** Close the page without warning, and open it again. Only what was stored survives. */
    reopen(start = true) {
      stop();
      app = open();
      if (start && app.useAvara.getState().account) this.start();
    },
    close: () => stop(),
  };
}

let clock = 0;
const now = () => new Date(Date.UTC(2026, 5, 1, 0, 0, clock++)).toISOString();
const newTrip = (title: string): Trip => {
  const at = now();
  return { ...generateTrip({ destinations: ["goa"], days: 1 }), title, createdAt: at, updatedAt: at };
};
const titles = (list: Iterable<Trip>) => [...list].map((t) => t.title).sort();
const OTHER = " (other version)";

const real = { setTimeout: globalThis.setTimeout, error: console.error };
test.beforeAll(() => {
  const quiet = { visibilityState: "visible", addEventListener() {}, removeEventListener() {} };
  Object.assign(globalThis, { window: quiet, document: quiet });
  // The engine's own waiting is left out, so that every run goes the same way. The tests say when to sync.
  globalThis.setTimeout = ((run: () => void, ms?: number) =>
    (ms ?? 0) >= 1000 ? 0 : real.setTimeout(run, ms)) as typeof setTimeout;
});
test.afterAll(() => {
  globalThis.setTimeout = real.setTimeout;
  for (const k of ["window", "document", "localStorage"]) Reflect.deleteProperty(globalThis, k);
});

test("a first sign-in that keeps failing halfway loses nothing, and finishes in the end", async () => {
  const account = cloud(dice(1)),
    laptop = browser(account),
    names = Array.from({ length: 12 }, (_, i) => `trip ${i}`);
  for (const n of names) laptop.state.upsertTrip(newTrip(n));
  laptop.state.addCollection("Monsoon");
  laptop.state.setPrefs({ homeCity: "pune" });
  laptop.join();
  laptop.start();
  account.trouble = 45;
  let rounds = 0;
  while (laptop.state.sync.state !== "saved" && rounds++ < 200) {
    await laptop.check();
    expect(titles(laptop.state.trips)).toEqual([...names].sort());
    if (rounds % 3 === 0) laptop.reopen();
  }
  expect(rounds).toBeGreaterThan(3);
  expect(titles(account.trips.values())).toEqual([...names].sort());
  expect(account.held.shelf!.collections).toContain("Monsoon");
  expect(account.held.settings!.prefs.homeCity).toBe("pune");
  laptop.close();
});

test("a second device gets everything, and nothing is written when nothing has changed", async () => {
  const account = cloud(dice(2)),
    laptop = browser(account),
    phone = browser(account);
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  phone.join();
  phone.start();
  await phone.check();
  expect(titles(phone.state.trips)).toEqual(["Goa"]);
  expect(phone.state.sync).toMatchObject({ ready: true, state: "saved", waiting: 0 });
  const before = account.writes;
  for (const d of [laptop, phone, laptop, phone]) await d.check();
  expect(account.writes).toBe(before);
  // An untouched browser has nothing to say about preferences or saved places, so nothing is made up for it.
  expect(account.held).toEqual({ shelf: null, settings: null });
  laptop.close();
  phone.close();
});

test("editing a trip while it is being sent never makes a copy of it", async () => {
  for (let seed = 1; seed <= 40; seed++) {
    const roll = dice(seed),
      account = cloud(roll),
      laptop = browser(account),
      t = newTrip("first");
    laptop.state.upsertTrip(t);
    laptop.join();
    laptop.start();
    await laptop.check();
    for (const title of ["second", "third"]) {
      laptop.state.upsertTrip({ ...t, title });
      const going = laptop.check();
      for (let k = roll(30); k > 0; k--) await null;
      laptop.state.upsertTrip({ ...t, title: `${title}, and then some` });
      await going;
      await laptop.check();
    }
    expect(titles(laptop.state.trips), `seed ${seed}`).toEqual(["third, and then some"]);
    expect(titles(account.trips.values()), `seed ${seed}`).toEqual(["third, and then some"]);
    laptop.close();
  }
});

test("an account set up again somewhere else never deletes what is here", async () => {
  const account = cloud(dice(3)),
    laptop = browser(account);
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  account.trips.clear();
  account.held.shelf = account.held.settings = null;
  account.since = "2026-02-02T00:00:00.000Z";
  await laptop.check();
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  expect(titles(account.trips.values())).toEqual(["Goa"]);
  laptop.close();
});

test("an account that has gone missing leaves this browser's copy alone", async () => {
  const account = cloud(dice(4)),
    laptop = browser(account);
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  account.since = null;
  account.trips.clear();
  await laptop.check();
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  expect(laptop.state.sync.state).toBe("closed");
  laptop.close();
});

test("when the session ends elsewhere, unsent work stays and everything else goes", async () => {
  for (const unsent of [true, false]) {
    const account = cloud(dice(5)),
      session: { user: User | null } = { user: asha },
      laptop = browser(account, session);
    laptop.state.upsertTrip(newTrip("Goa"));
    laptop.state.pushChat({ id: "m", role: "user", text: "Hello" } as AvaraState["chat"][number]);
    laptop.join();
    laptop.start();
    await laptop.check();
    if (unsent) laptop.state.upsertTrip(newTrip("Hampi"));
    account.since = null;
    session.user = null;
    await laptop.check();
    expect(laptop.state.user).toBeNull();
    expect(laptop.state.chat).toHaveLength(1);
    expect(titles(laptop.state.trips)).toEqual(unsent ? ["Goa", "Hampi"] : []);
    expect(!!laptop.state.account).toBe(unsent);
    if (unsent) {
      // The same person comes back, and it finishes what it was doing.
      account.since = "2026-01-01T00:00:00.000Z";
      session.user = asha;
      laptop.join();
      laptop.start();
      await laptop.check();
      expect(titles(account.trips.values())).toEqual(["Goa", "Hampi"]);
    }
    laptop.close();
  }
});

test("signing out waits for unsent changes, and brings back what was set aside", async () => {
  const account = cloud(dice(6)),
    laptop = browser(account);
  laptop.state.upsertTrip(newTrip("Somebody else's"));
  laptop.join(false);
  expect(laptop.state.trips).toEqual([]);
  laptop.start();
  await laptop.check();
  laptop.state.upsertTrip(newTrip("Mine"));
  account.trouble = 100;
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 1 } });
  expect(titles(laptop.state.trips)).toEqual(["Mine"]);
  account.trouble = 0;
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 0 } });
  expect(titles(laptop.state.trips)).toEqual(["Somebody else's"]);
  expect(laptop.state).toMatchObject({ user: null, account: null, aside: null });
  expect(titles(account.trips.values())).toEqual(["Mine"]);
  laptop.close();
});

test("signing out sends what is waiting even if saving had never started", async () => {
  const account = cloud(dice(9)),
    laptop = browser(account);
  laptop.join();
  laptop.start();
  await laptop.check();
  laptop.state.upsertTrip(newTrip("Goa"));
  // The page is opened on a bad connection, and the code that saves only arrives when somebody presses a button.
  laptop.reopen(false);
  account.trouble = 100;
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 1 } });
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  account.trouble = 0;
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 0 } });
  expect(titles(account.trips.values())).toEqual(["Goa"]);
  expect(laptop.state.user).toBeNull();
  laptop.close();
});

test("asking for another try starts saving if it had never started", async () => {
  const account = cloud(dice(10)),
    laptop = browser(account);
  laptop.join();
  laptop.start();
  await laptop.check();
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.reopen(false);
  await laptop.check();
  expect(titles(account.trips.values())).toEqual(["Goa"]);
  expect(laptop.state.sync.state).toBe("saved");
  laptop.close();
});

test("pressing Sign out after the session has ended elsewhere keeps unsent work", async () => {
  const account = cloud(dice(11)),
    session: { user: User | null } = { user: asha },
    laptop = browser(account, session);
  laptop.join();
  laptop.start();
  await laptop.check();
  laptop.state.upsertTrip(newTrip("Goa"));
  session.user = null;
  account.api.trips.update = async () => ({ ok: false, code: "signed-out", message: "" });
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 0 } });
  expect(laptop.state.user).toBeNull();
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  laptop.close();
});

test("signing out of an account that has gone missing doesn't clear the only copy without asking", async () => {
  const account = cloud(dice(12)),
    laptop = browser(account);
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  account.since = null;
  account.trips.clear();
  await laptop.check();
  expect(laptop.state.sync.state).toBe("closed");
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 1 } });
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  // Asking twice doesn't make it any less true.
  expect(await laptop.signOut()).toEqual({ ok: true, data: { waiting: 1 } });
  expect(await laptop.signOut(true)).toEqual({ ok: true, data: { waiting: 0 } });
  expect(laptop.state).toMatchObject({ user: null, account: null, trips: [] });
  laptop.close();
});

test("signing out doesn't wait for ever when nothing answers", async () => {
  const account = cloud(dice(13)),
    laptop = browser(account),
    slow = globalThis.setTimeout;
  laptop.join();
  laptop.start();
  await laptop.check();
  laptop.state.upsertTrip(newTrip("Goa"));
  account.api.trips.update = () => new Promise(() => {});
  // Every wait is cut short, so that this one doesn't have to be sat through.
  globalThis.setTimeout = ((run: () => void, ms = 0) => real.setTimeout(run, Math.min(ms, 20))) as typeof setTimeout;
  try {
    const stuck = new Promise((done) => real.setTimeout(done, 3000, "stuck"));
    expect(await Promise.race([laptop.signOut(), stuck])).toEqual({ ok: true, data: { waiting: 1 } });
    expect(titles(laptop.state.trips)).toEqual(["Goa"]);
    expect(await Promise.race([laptop.signOut(true), stuck])).toEqual({ ok: true, data: { waiting: 0 } });
    expect(laptop.state).toMatchObject({ user: null, account: null, trips: [] });
  } finally {
    globalThis.setTimeout = slow;
    laptop.close();
  }
});

test("saving that starts late leaves an account alone while it is being deleted", async () => {
  const account = cloud(dice(14)),
    laptop = browser(account);
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  laptop.reopen(false);
  // The trips go first. Then the connection drops, and nothing else does.
  account.api.account.remove = async () => {
    account.trips.clear();
    laptop.start();
    for (let k = 0; k < 200; k++) await null;
    return NO;
  };
  expect(await laptop.remove()).toEqual(NO);
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  laptop.close();
});

test("something the account can't read is left exactly as it is", async () => {
  const account = cloud(dice(7)),
    laptop = browser(account);
  account.unread = ["from-the-future"];
  account.api.trips.update = async () => ({ ok: false, code: "invalid", message: "" });
  laptop.state.upsertTrip(newTrip("Goa"));
  laptop.join();
  laptop.start();
  await laptop.check();
  expect(laptop.state.sync).toMatchObject({ state: "refused", waiting: 1, unread: 1 });
  expect(titles(laptop.state.trips)).toEqual(["Goa"]);
  laptop.close();
});

test("an untouched browser starts out agreeing with an untouched account", () => {
  const laptop = browser(cloud(dice(8)));
  laptop.join();
  expect(laptop.state.account!.seen).toEqual(START);
  expect(laptop.state.prefs).toEqual(DEFAULTS.prefs);
});

/** Whatever happens, in whatever order, every edit is still somewhere at the end and every device agrees. */
for (const part of [0, 1, 2, 3])
  test(`devices failing, closing and clashing at random never lose an edit (${part + 1} of 4)`, async () => {
    for (let seed = part * 75 + 1; seed <= (part + 1) * 75; seed++) await clashes(seed);
  });

async function clashes(seed: number) {
  clock = 0;
  const roll = dice(seed),
    account = cloud(roll),
    devices = [browser(account), browser(account), browser(account)],
    kept = new Set<string>(),
    story: string[] = [];
  const replaced = (title: string) => kept.delete(title.replaceAll(OTHER, ""));
  for (const [i, d] of devices.entries()) {
    // Each browser was used for a while before anyone signed in.
    d.state.upsertTrip(newTrip(`before ${i}`));
    kept.add(`before ${i}`);
    d.join();
    d.start();
  }
  account.trouble = roll(50);
  let n = 0;
  for (let step = 0; step < 40; step++) {
    const i = roll(3),
      d = devices[i],
      list = d.state.trips,
      t = list[roll(Math.max(1, list.length))],
      mark = `edit ${n++}`;
    switch (roll(8)) {
      case 0:
        d.state.upsertTrip(newTrip(mark));
        kept.add(mark);
        story.push(`${i} makes ${mark}`);
        break;
      case 1:
      case 2:
        if (!t) break;
        d.state.upsertTrip({ ...t, title: mark, updatedAt: now() });
        replaced(t.title);
        kept.add(mark);
        story.push(`${i} turns "${t.title}" into ${mark}`);
        break;
      case 3:
        if (!t || roll(3)) break;
        d.state.deleteTrip(t.id);
        replaced(t.title);
        story.push(`${i} deletes "${t.title}"`);
        break;
      case 4:
        d.reopen();
        story.push(`${i} closes and opens again`);
        break;
      case 5: {
        // Two at once, their steps mixed together.
        const other = devices[(i + 1) % 3];
        await Promise.all([d.check(), other.check()]);
        story.push(`${i} and ${(i + 1) % 3} sync together`);
        break;
      }
      default:
        // Sometimes an edit is made while the sync is on its way.
        if (t && roll(3) === 0) {
          const going = d.check();
          for (let k = roll(12); k > 0; k--) await null;
          const still = d.state.trips.find((x) => x.id === t.id);
          if (still) {
            d.state.upsertTrip({ ...still, title: mark, updatedAt: now() });
            replaced(still.title);
            kept.add(mark);
            story.push(`${i} turns "${still.title}" into ${mark} while syncing`);
          }
          await going;
        } else {
          await d.check();
          story.push(`${i} syncs`);
        }
    }
  }
  account.trouble = 0;
  for (let round = 0; round < 4; round++) for (const d of devices) await d.check();
  const end = titles(account.trips.values()),
    tell = `seed ${seed}\n${story.join("\n")}\nend: ${end.join(", ")}`;
  for (const d of devices) {
    expect(titles(d.state.trips), tell).toEqual(end);
    expect(d.state.sync, tell).toMatchObject({ state: "saved", waiting: 0 });
    d.close();
  }
  for (const mark of kept)
    expect(
      end.some((x) => x.replaceAll(OTHER, "") === mark),
      `lost "${mark}", ${tell}`,
    ).toBe(true);
}
