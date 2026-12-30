/**
 * Keeps this browser and someone's account in step.
 *
 * The copy in this browser comes first. Every screen reads and writes the store and never waits for the network, and this
 * carries the changes across in the background. A change counts as sent only once the account has confirmed that one change,
 * so closing the page or losing the connection halfway leaves the rest waiting here for next time.
 */
import {
  homeOf,
  merge,
  only,
  printAll,
  putTogether,
  same,
  takeApart,
  unsent,
  type Pieces,
  type Seen,
} from "@/lib/library";
import { api } from "@/services";
import type { Result, Settings, Shelf, Trip } from "@/types";
import { visitToNote } from "./visits";
import { BLANK, catchUp, isCatchingUp, START, useAvara, type SyncStatus } from ".";

/** Wait for a pause in someone's typing or dragging before sending it. */
const PAUSE = 1200;
/** Coming back to the page after this long checks for changes from other devices, and so does leaving it open. */
const STALE = 60_000,
  BEAT = 5 * 60_000;
/** How long somebody signing out waits for the last changes to go, and how long to wait after each failure in a row. */
const PATIENCE = 10_000,
  RETRY = [4_000, 15_000, 60_000, 300_000];
const PARTS = ["trips", "saved", "collections", "outings", "prefs", "privacy", "notifications"] as const;

type Failure = Extract<Result<never>, { ok: false }>;

const libraryOf = (trips: Trip[], shelf: Shelf | null, settings: Settings | null) => ({
  ...BLANK,
  trips,
  ...(shelf && { saved: shelf.items, collections: shelf.collections, outings: shelf.outings }),
  ...(settings && { prefs: settings.prefs, privacy: settings.privacy, notifications: settings.notifications }),
});

function create(who: string) {
  let stopped = false,
    paused = false,
    /** The account isn't open, so whatever is in this browser is nowhere else. */
    alone = false,
    /** The team has paused the account. It can be read, but it takes nothing new. */
    onHold = false,
    noting: Promise<void> | null = null,
    unwelcome = "",
    running: Promise<void> | null = null,
    again = false,
    edited = false,
    look = true,
    lookedAt = 0,
    unread = 0,
    failures = 0,
    timer: ReturnType<typeof setTimeout> | undefined,
    offAuth: (() => void) | undefined;
  /** What the account wouldn't take, so it isn't offered again until it changes. */
  const refused = new Map<string, string>();

  const link = () => useAvara.getState().account,
    here = () => !stopped && !paused && link()?.id === who,
    mine = () => takeApart(useAvara.getState()),
    seen = (): Seen => link()?.seen ?? {},
    waiting = () => unsent(mine(), seen()),
    signature = (home: string) => JSON.stringify(printAll(only(home, mine()))),
    /** Documents with something to send, new trips first. */
    todo = () =>
      [...new Set(waiting().map(homeOf))]
        .filter((home) => refused.get(home) !== signature(home))
        .sort((a, b) => Number(a in seen()) - Number(b in seen()));

  const status = (state: SyncStatus["state"]) => ({
    sync: { ready: lookedAt > 0, state, waiting: waiting().length, unread },
  });
  const say = (state: SyncStatus["state"]) => {
    if (here()) useAvara.setState(status(state));
  };

  /**
   * Take in what the account holds, for the documents named. `base` is what the two sides had in common, so anything changed
   * here in the meantime is kept and goes up next.
   */
  function take(homes: (home: string) => boolean, held: Pieces, base: Seen) {
    catchUp();
    if (!here()) return;
    useAvara.setState((s) => {
      const all = [...takeApart(s)],
        inside = new Map(all.filter(([k]) => homes(homeOf(k)))),
        outside = all.filter(([k]) => !homes(homeOf(k))),
        next = putTogether(s, new Map([...outside, ...merge(inside, held, base)]));
      return {
        ...next,
        activeTripId: next.trips.some((t) => t.id === s.activeTripId) ? s.activeTripId : null,
        account: {
          ...s.account!,
          seen: {
            ...Object.fromEntries(Object.entries(s.account!.seen).filter(([k]) => !homes(homeOf(k)))),
            ...printAll(held),
          },
        },
      };
    });
  }

  /** The account isn't set up. Either it has been deleted, or something went wrong and it needs setting up again. */
  async function closed(): Promise<Failure | null> {
    const now = await api.auth.current();
    if (!now.ok) return now;
    if (now.data?.id !== who) ended();
    else if (here()) {
      alone = true;
      stop();
      useAvara.setState(status("closed"));
    }
    return null;
  }

  /** The session is over: signed out in another tab, a new password set, or the account deleted. */
  function ended() {
    catchUp();
    if (!here()) return;
    stop();
    const s = useAvara.getState();
    if (waiting().length) {
      // Never throw away work that exists nowhere else.
      s.setUser(null);
      s.toast("You've been signed out before everything was saved to your account. Sign in again to finish.");
    } else {
      s.leave(false);
      s.toast("You've been signed out. Sign in again to see your trips.");
    }
  }

  async function read(): Promise<Failure | null> {
    const opened = await api.account.opened(who);
    if (!opened.ok) return opened;
    if (!opened.data) return closed();
    const { since } = opened.data;
    onHold = !!opened.data.paused;
    const [trips, shelf, settings] = await Promise.all([
      api.trips.list(who),
      api.shelf.get(who),
      api.settings.get(who),
    ]);
    if (!trips.ok) return trips;
    if (!shelf.ok && shelf.code !== "invalid") return shelf;
    if (!settings.ok && settings.code !== "invalid") return settings;
    if (!here()) return null;

    // The account was set up afresh somewhere else. Nothing has been agreed with the new one, so nothing here gets deleted.
    if (link()!.since !== since) useAvara.setState((s) => ({ account: { ...s.account!, since, seen: START } }));

    const unreadable = new Set(trips.data.unread.map((id) => `trip:${id}`));
    if (!shelf.ok) unreadable.add("shelf");
    if (!settings.ok) unreadable.add("settings");
    const held = takeApart(
      libraryOf(trips.data.trips, shelf.ok ? shelf.data : null, settings.ok ? settings.data : null),
    );
    for (const key of [...held.keys()]) if (unreadable.has(homeOf(key))) held.delete(key);
    lookedAt = Date.now();
    unread = trips.data.unread.length;
    take((home) => !unreadable.has(home), held, seen());
    return null;
  }

  /** Hand one document's new content to the account. `decide` is given what is there now. */
  function write(home: string, decide: (theirs: Pieces) => Pieces): Promise<Result<unknown>> {
    if (home === "shelf")
      return api.shelf.update(who, (now) => {
        const theirs = only(home, takeApart(libraryOf([], now, null))),
          next = decide(theirs);
        if (same(theirs, next)) return now;
        const l = putTogether(libraryOf([], now, null), next);
        return { ...now, items: l.saved, collections: l.collections, outings: l.outings };
      });
    if (home === "settings")
      return api.settings.update(who, (now) => {
        const theirs = only(home, takeApart(libraryOf([], null, now))),
          next = decide(theirs);
        if (same(theirs, next)) return now;
        const l = putTogether(libraryOf([], null, now), next);
        return { ...now, prefs: l.prefs, privacy: l.privacy, notifications: l.notifications };
      });
    return api.trips.update(who, home.slice("trip:".length), (now) => {
      const theirs: Pieces = new Map(now ? [[home, now]] : []),
        next = decide(theirs);
      return same(theirs, next) ? now : ((next.get(home) as Trip | undefined) ?? null);
    });
  }

  async function send(home: string): Promise<Failure | null> {
    let base: Seen = {},
      held: Pieces = new Map();
    const r = await write(home, (theirs) => {
      const now = only(home, mine()),
        next = merge(now, theirs, seen());
      // Both sides changed the same trip. Bring the other version home before writing over it, so there is never a moment
      // when it exists nowhere.
      const clash = [...next.keys()].some((k) => homeOf(k) !== home);
      base = clash ? seen() : printAll(now);
      held = clash ? theirs : next;
      return held;
    });
    if (!here()) return null;
    if (!r.ok) return r;
    take((h) => h === home, held, base);
    return null;
  }

  async function pass(): Promise<Failure | null> {
    if (look) {
      const trouble = await read();
      if (trouble) return trouble;
      look = false;
    }
    if (onHold) return null;
    // Sending one thing can bring another home, so go round until nothing is left.
    for (let round = 0; round < 8 && here(); round++) {
      const homes = todo();
      if (!homes.length) break;
      for (const home of homes) {
        if (!here()) return null;
        say("saving");
        const offered = signature(home),
          trouble = await send(home);
        if (trouble?.code === "invalid") refused.set(home, offered);
        else if (trouble) return trouble;
        else refused.delete(home);
      }
    }
    return null;
  }

  /** Note the visit, once everything else is safe. If it doesn't work out nobody is bothered, and the next look tries again. */
  function note() {
    const what = !noting && here() ? visitToNote(useAvara.getState()) : null,
      asked = JSON.stringify(what);
    if (!what || asked === unwelcome) return;
    noting = (async () => {
      const r = await api.account.visit(who, what.visit);
      if (!r.ok) {
        if (r.code === "invalid") unwelcome = asked;
      } else {
        catchUp();
        if (here()) useAvara.setState((s) => ({ account: { ...s.account!, noted: what.noted } }));
      }
    })()
      .catch(() => {})
      .finally(() => {
        noting = null;
      });
  }

  const after = (ms: number, thenLook = false) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Nobody is looking. Coming back to the page checks anyway.
      if (thenLook && document.visibilityState === "hidden") return;
      look ||= thenLook;
      void go();
    }, ms);
  };

  /** Only one pass runs at a time. Asking for another while one is running makes it go round once more. */
  function go(): Promise<void> {
    if (running) {
      again = true;
      return running;
    }
    if (!here()) return Promise.resolve();
    clearTimeout(timer);
    running = (async () => {
      do {
        again = edited = false;
        const trouble = await pass().catch((e: unknown): Failure => {
          console.error("Saving to the account:", e);
          return { ok: false, code: "busy", message: "" };
        });
        if (!here()) return;
        if (trouble?.code === "signed-out") return ended();
        if (trouble) {
          say(trouble.code === "busy" ? "busy" : "offline");
          return after(RETRY[Math.min(failures++, RETRY.length - 1)]);
        }
      } while (again);
      failures = 0;
      offAuth ??= api.auth.watch((u) => {
        if (u?.id !== who) ended();
      });
      if (onHold) {
        say("paused");
        after(BEAT, true);
      } else if (todo().length || edited) {
        say("saving");
        after(PAUSE);
      } else {
        say(waiting().length ? "refused" : "saved");
        after(BEAT, true);
        note();
      }
    })().finally(() => {
      running = null;
    });
    return running;
  }

  const back = () => {
    if (document.visibilityState === "hidden") {
      if (waiting().length) void go();
    } else if (Date.now() - lookedAt > STALE) {
      look = true;
      void go();
    }
  };
  const online = () => {
    failures = 0;
    look = true;
    void go();
  };

  const offStore = useAvara.subscribe((s, was) => {
    // The tab that made a change is the one that sends it.
    if (!here() || isCatchingUp() || PARTS.every((k) => s[k] === was[k])) return;
    if (running) {
      edited = true;
      return;
    }
    if (!waiting().length) return;
    // While the account can't be reached the next try is already set, so more edits don't bring it forward.
    if (failures) return say(s.sync.state);
    say("saving");
    after(PAUSE);
  });
  document.addEventListener("visibilitychange", back);
  window.addEventListener("focus", back);
  window.addEventListener("online", online);

  function stop() {
    stopped = true;
    clearTimeout(timer);
    offStore();
    offAuth?.();
    document.removeEventListener("visibilitychange", back);
    window.removeEventListener("focus", back);
    window.removeEventListener("online", online);
  }

  void go();
  return {
    who,
    stop,
    over: () => stopped,
    /** Send everything now. Resolves to how many things would be lost if this browser forgot them. */
    async flush() {
      const sent = go().then(() => (todo().length ? go() : undefined));
      // A connection can hang without ever failing. Nobody should be stuck here because of it.
      await Promise.race([sent, new Promise((done) => setTimeout(done, PATIENCE))]);
      return alone ? unsent(mine(), START).length : here() ? waiting().length : 0;
    },
    /** Look for changes from other devices now. */
    check() {
      failures = 0;
      look = true;
      if (!lookedAt) say("opening");
      return go();
    },
    /** Hold still while the account is being deleted. */
    async pause() {
      paused = true;
      clearTimeout(timer);
      await running;
      await noting;
    },
    resume() {
      paused = false;
      look = true;
      void go();
    },
  };
}

let engine: ReturnType<typeof create> | null = null;
/** The engine for this person. Starts one, unless theirs is running or being held still. */
function engineFor(who: string) {
  if (engine?.who !== who || engine.over()) {
    engine?.stop();
    engine = create(who);
  }
  return engine;
}
/**
 * The engine for whoever is signed in. Normally running already. It isn't if this code couldn't be fetched when the page
 * opened and has only just arrived. Then whoever asks for something here is what starts it.
 */
function current() {
  const { user, account } = useAvara.getState();
  return user?.provenance === "live" && account?.id === user.id ? engineFor(user.id) : engine;
}

/** Start keeping this person's account in step with this browser. Returns a way to stop. */
export function start(who: string) {
  const mine = engineFor(who);
  return () => {
    mine.stop();
    if (engine === mine) engine = null;
  };
}

/** Look for changes from other devices, and send whatever is waiting here. */
export const check = () => current()?.check() ?? Promise.resolve();

/**
 * Sign out, and take the account's copy out of this browser. If something exists nowhere but here nothing happens, and this
 * resolves to how many such things there are. Pass `anyway` to give those up.
 */
export async function signOut(anyway = false): Promise<Result<{ waiting: number }>> {
  const mine = current(),
    left = anyway ? 0 : ((await mine?.flush()) ?? 0);
  if (left) return { ok: true, data: { waiting: left } };
  // Trying to save may have shown that the session was over already. That has kept anything unsent, so leave it alone.
  if (!useAvara.getState().user) return { ok: true, data: { waiting: 0 } };
  // Whatever is still on its way no longer matters, so there is no need to wait for it.
  void mine?.pause();
  const r = await api.auth.signOut();
  if (!r.ok) {
    mine?.resume();
    return r;
  }
  mine?.stop();
  useAvara.getState().leave(true);
  useAvara.getState().toast("Signed out");
  return { ok: true, data: { waiting: 0 } };
}

/** Delete the account and everything in it, here and there. */
export async function removeAccount(who: string, password?: string): Promise<Result<null>> {
  const mine = current();
  await mine?.pause();
  const r = await api.account.remove(who, password);
  if (r.ok) {
    mine?.stop();
    useAvara.getState().leave(true);
  } else mine?.resume();
  return r;
}
