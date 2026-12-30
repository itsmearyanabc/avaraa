import type { Outing, SavedItem, Settings, Trip } from "@/types";

/*
 * Bringing two copies of someone's library together: the one in this browser and the one in their account.
 *
 * A library is taken apart into pieces, one for each trip, outing, saved thing, collection and setting. For each piece we
 * remember a fingerprint of what the two copies last agreed on. That shows which side has changed since, so a change on one
 * device never undoes a different change on another.
 */

/** The part of the store an account keeps. */
export interface Library extends Settings {
  trips: Trip[];
  saved: SavedItem[];
  collections: string[];
  outings: Outing[];
}
export type Pieces = ReadonlyMap<string, unknown>;
/** What the browser and the account last agreed on: a fingerprint for every piece they both had. */
export type Seen = Record<string, string>;

const SETTINGS = ["prefs", "privacy", "notifications"] as const;
const isSetting = (key: string) => SETTINGS.some((s) => key.startsWith(`${s}:`));
/** The document each piece is stored in: a trip has its own, the rest share two. */
export const homeOf = (key: string) => (key.startsWith("trip:") ? key : isSetting(key) ? "settings" : "shelf");

export function takeApart(l: Library): Map<string, unknown> {
  const out = new Map<string, unknown>();
  for (const t of l.trips) out.set(`trip:${t.id}`, t);
  for (const c of l.collections) out.set(`collection:${c}`, true);
  for (const s of l.saved) out.set(`saved:${s.key}`, s);
  for (const o of l.outings) out.set(`outing:${o.id}`, o);
  for (const part of SETTINGS)
    for (const [k, v] of Object.entries(l[part])) if (v !== undefined) out.set(`${part}:${k}`, v);
  return out;
}

/** The same text for the same content, whatever order the fields are in. */
const spell = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(spell).join()}]`
    : v && typeof v === "object"
      ? `{${Object.entries(v)
          .filter(([, x]) => x !== undefined)
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([k, x]) => `${JSON.stringify(k)}:${spell(x)}`)
          .join()}}`
      : (JSON.stringify(v) ?? "null");

/** A 53-bit hash (cyrb53). Short enough to remember one for every piece. */
function hash(s: string) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** Nothing in the store is ever changed in place, so an object's fingerprint only has to be worked out once. */
const known = new WeakMap<object, string>();
export function print(v: unknown): string | undefined {
  if (v === undefined) return undefined;
  if (v === null || typeof v !== "object") return hash(spell(v));
  let p = known.get(v);
  // When a trip was last touched isn't part of what it says.
  if (!p) known.set(v, (p = hash(spell("updatedAt" in v ? { ...v, updatedAt: undefined } : v))));
  return p;
}
export const printAll = (all: Pieces): Seen => Object.fromEntries([...all].map(([k, v]) => [k, print(v)!]));

/** Pieces that have changed here since the two copies last agreed, including anything deleted. */
export const unsent = (mine: Pieces, seen: Seen) =>
  [...new Set([...mine.keys(), ...Object.keys(seen)])].filter((k) => print(mine.get(k)) !== seen[k]);

const OTHER = " (other version)";
/** The same piece was changed in two places. Trips are kept twice, because either version may be the one that matters. */
function both(key: string, mine: unknown, theirs: unknown): [keep: unknown, copy?: Trip] {
  if (key.startsWith("trip:")) {
    const [a, b] = [mine as Trip, theirs as Trip],
      [keep, other] = a.updatedAt > b.updatedAt ? [a, b] : [b, a];
    return [
      keep,
      {
        ...other,
        // Every device that meets this clash comes up with the same id, so the copy is only ever made once.
        id: `${other.id}-${print(other)}`,
        title: other.title.endsWith(OTHER) ? other.title : other.title + OTHER,
      },
    ];
  }
  // Saved on two devices: hold on to the one that has been sorted into a collection.
  if (key.startsWith("saved:"))
    return [(theirs as SavedItem).collection || !(mine as SavedItem).collection ? theirs : mine];
  return [theirs];
}

/**
 * Combine the two copies. Where only one side changed, that change stands. A piece edited on one side and deleted on the other
 * stays, so nothing someone has just worked on can disappear.
 */
export function merge(mine: Pieces, theirs: Pieces, seen: Seen): Map<string, unknown> {
  const out = new Map<string, unknown>(),
    copies: Trip[] = [];
  for (const key of new Set([...theirs.keys(), ...mine.keys()])) {
    const m = mine.get(key),
      t = theirs.get(key),
      [pm, pt, was] = [print(m), print(t), seen[key]];
    let keep: unknown;
    if (pm === pt) keep = m;
    else if (isSetting(key) && (m === undefined || t === undefined)) keep = m ?? t;
    else if (pm === was) keep = t;
    else if (pt === was) keep = m;
    else if (m === undefined || t === undefined) keep = m ?? t;
    else {
      const [one, copy] = both(key, m, t);
      keep = one;
      if (copy) copies.push(copy);
    }
    if (keep !== undefined) out.set(key, keep);
  }
  for (const c of copies) if (!mine.has(`trip:${c.id}`) && !theirs.has(`trip:${c.id}`)) out.set(`trip:${c.id}`, c);
  // Something was filed under a collection that has been deleted elsewhere. The filing is newer, so the collection stays.
  for (const [key, v] of [...out]) {
    const c = key.startsWith("saved:") && (v as SavedItem).collection;
    if (c) out.set(`collection:${c}`, true);
  }
  return out;
}

export const same = (a: Pieces, b: Pieces) =>
  a.size === b.size && [...a].every(([k, v]) => print(v) === print(b.get(k)));
export const only = (home: string, all: Pieces) => new Map([...all].filter(([k]) => homeOf(k) === home));

/** Update a list in place of the old one, keeping its order. Whatever is new to it slots in by date, newest first. */
function relist<T>(now: T[], all: Pieces, kind: string, id: (x: T) => string, date: (x: T) => string): T[] {
  const wanted = new Map([...all].filter(([k]) => k.startsWith(kind)).map(([k, v]) => [k.slice(kind.length), v as T])),
    next = now.flatMap((x) => (wanted.has(id(x)) ? [wanted.get(id(x))!] : [])),
    had = new Set(now.map(id)),
    fresh = [...wanted].filter(([k]) => !had.has(k)).map(([, v]) => v);
  if (!fresh.length) return next.length === now.length && next.every((x, i) => x === now[i]) ? now : next;
  return [...next, ...fresh].sort((a, b) => date(b).localeCompare(date(a)));
}
const refield = <T extends object>(now: T, all: Pieces, part: string): T => {
  const next = Object.fromEntries(
    [...all].filter(([k]) => k.startsWith(`${part}:`)).map(([k, v]) => [k.slice(part.length + 1), v]),
  );
  return Object.entries(next).every(([k, v]) => print(v) === print(now[k as keyof T])) ? now : { ...now, ...next };
};

/** Put a library back together. Any list that comes out unchanged is the very same object, so nothing redraws for no reason. */
export function putTogether(now: Library, all: Pieces): Library {
  const names = [...all.keys()].filter((k) => k.startsWith("collection:")).map((k) => k.slice("collection:".length));
  return {
    trips: relist(
      now.trips,
      all,
      "trip:",
      (t) => t.id,
      (t) => t.createdAt,
    ),
    saved: relist(
      now.saved,
      all,
      "saved:",
      (s) => s.key,
      (s) => s.at,
    ),
    outings: relist(
      now.outings,
      all,
      "outing:",
      (o) => o.id,
      (o) => o.createdAt,
    ),
    collections: names.join("\n") === now.collections.join("\n") ? now.collections : names,
    prefs: refield(now.prefs, all, "prefs"),
    privacy: refield(now.privacy, all, "privacy"),
    notifications: refield(now.notifications, all, "notifications"),
  };
}
