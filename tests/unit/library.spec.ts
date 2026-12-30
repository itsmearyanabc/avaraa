import { expect, test } from "@playwright/test";
import { FIRST_COLLECTIONS, DEFAULTS } from "@/data/defaults";
import { merge, print, printAll, putTogether, takeApart, unsent, type Library, type Seen } from "@/lib/library";
import { generateTrip } from "@/lib/planner/generate";
import type { Outing, SavedItem, Trip } from "@/types";
import { dice } from "./dice";

/* Two copies of a library being brought together. No browser and no account here, only the rules for who wins. */

const blank: Library = { ...DEFAULTS, trips: [], saved: [], collections: FIRST_COLLECTIONS, outings: [] };
const START = printAll(takeApart(blank));
let made = 0;
const trip = (id: string, over: Partial<Trip> = {}): Trip => ({
  ...generateTrip({ destinations: ["goa"], days: 2 }),
  id,
  title: id,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, made++)).toISOString(),
  ...over,
});
const place = (ref: string, over: Partial<SavedItem> = {}): SavedItem => ({
  key: `destination:${ref}`,
  kind: "destination",
  ref,
  title: ref,
  sub: "",
  href: `/destinations/${ref}`,
  at: new Date(Date.UTC(2026, 0, 1, 0, 0, made++)).toISOString(),
  ...over,
});
/** Merge two libraries and put the result back together. */
const join = (mine: Partial<Library>, theirs: Partial<Library>, seen: Seen = START) => {
  const m = { ...blank, ...mine };
  return putTogether(m, merge(takeApart(m), takeApart({ ...blank, ...theirs }), seen));
};
const agreed = (l: Partial<Library>) => printAll(takeApart({ ...blank, ...l }));
const titles = (l: Library) => l.trips.map((t) => t.title).sort();

test("a first sign-in keeps what is on the device and what is in the account", () => {
  const out = join(
    { trips: [trip("mine")], saved: [place("goa")] },
    { trips: [trip("theirs")], saved: [place("hampi")], collections: [...FIRST_COLLECTIONS, "Monsoon"] },
  );
  expect(titles(out)).toEqual(["mine", "theirs"]);
  expect(out.saved.map((s) => s.ref).sort()).toEqual(["goa", "hampi"]);
  expect(out.collections).toEqual([...FIRST_COLLECTIONS, "Monsoon"]);
});

test("a first sign-in takes preferences from whichever side has any, and the account's when both do", () => {
  const prefs = (over: Partial<Library["prefs"]>) => ({ prefs: { ...DEFAULTS.prefs, ...over } });
  expect(join(prefs({ homeCity: "pune" }), {}).prefs.homeCity).toBe("pune");
  expect(join({}, prefs({ homeCity: "pune" })).prefs.homeCity).toBe("pune");
  const out = join(prefs({ homeCity: "pune", tripBudget: 9000 }), prefs({ homeCity: "mumbai" })).prefs;
  expect([out.homeCity, out.tripBudget]).toEqual(["mumbai", 9000]);
});

test("a change on one side reaches the other, and so does a deletion", () => {
  const was = trip("t"),
    now = { ...was, title: "changed" },
    seen = agreed({ trips: [was] });
  expect(titles(join({ trips: [now] }, { trips: [was] }, seen))).toEqual(["changed"]);
  expect(titles(join({ trips: [was] }, { trips: [now] }, seen))).toEqual(["changed"]);
  expect(titles(join({ trips: [] }, { trips: [was] }, seen))).toEqual([]);
  expect(titles(join({ trips: [was] }, { trips: [] }, seen))).toEqual([]);
});

test("a trip edited in one place and deleted in another stays", () => {
  const was = trip("t"),
    now = { ...was, title: "changed" },
    seen = agreed({ trips: [was] });
  expect(titles(join({ trips: [now] }, { trips: [] }, seen))).toEqual(["changed"]);
  expect(titles(join({ trips: [] }, { trips: [now] }, seen))).toEqual(["changed"]);
});

test("a trip edited in two places is kept twice, and every device makes the same copy", () => {
  const was = trip("t"),
    seen = agreed({ trips: [was] }),
    phone = { ...was, title: "phone", updatedAt: "2026-05-02T00:00:00.000Z" },
    laptop = { ...was, title: "laptop", updatedAt: "2026-05-01T00:00:00.000Z" };
  const a = join({ trips: [phone] }, { trips: [laptop] }, seen),
    b = join({ trips: [laptop] }, { trips: [phone] }, seen);
  expect(titles(a)).toEqual(["laptop (other version)", "phone"]);
  expect(a.trips.find((t) => t.id === "t")!.title).toBe("phone");
  expect(b.trips.map((t) => t.id).sort()).toEqual(a.trips.map((t) => t.id).sort());

  // The other device now meets the copy that has already been made. It must not make another.
  const settled = join({ trips: [laptop] }, { trips: a.trips }, seen);
  expect(titles(settled)).toEqual(["laptop (other version)", "phone"]);
});

test("the same edit on both sides isn't a clash, whatever time each one happened", () => {
  const was = trip("t"),
    seen = agreed({ trips: [was] }),
    a = { ...was, title: "new", updatedAt: "2026-05-01T00:00:00.000Z" },
    b = { ...was, title: "new", updatedAt: "2026-05-02T00:00:00.000Z" };
  expect(titles(join({ trips: [a] }, { trips: [b] }, seen))).toEqual(["new"]);
});

test("saved places: one copy, sorted if either was, and a collection still in use survives", () => {
  const goa = place("goa");
  const sorted = { ...goa, collection: "Someday" };
  expect(join({ saved: [sorted] }, { saved: [goa] }).saved).toEqual([sorted]);
  expect(join({ saved: [goa] }, { saved: [sorted] }).saved).toEqual([sorted]);

  // "Someday" was deleted on the other device while something new was filed under it here.
  const seen = agreed({ saved: [goa] }),
    out = join({ saved: [goa, place("hampi", { collection: "Someday" })] }, { saved: [goa], collections: [] }, seen);
  expect(out.collections).toEqual(["Someday"]);
  // Without anything new in it, the deletion stands.
  expect(join({ saved: [goa] }, { saved: [goa], collections: [] }, seen).collections).toEqual([]);
});

test("a setting never goes missing, even if one side has never heard of it", () => {
  const { language: _l, ...older } = DEFAULTS.prefs;
  void _l;
  const out = join({}, { prefs: older as Library["prefs"] }, agreed({}));
  expect(out.prefs.language).toBe("English");
});

test("only what differs counts as waiting to be sent", () => {
  const t = trip("t"),
    seen = agreed({ trips: [t] }),
    left = (l: Partial<Library>) => unsent(takeApart({ ...blank, ...l }), seen).sort();
  expect(left({ trips: [t] })).toEqual([]);
  expect(left({ trips: [{ ...t, updatedAt: "2030-01-01T00:00:00.000Z" }] })).toEqual([]);
  expect(left({ trips: [] })).toEqual(["trip:t"]);
  expect(left({ trips: [t, trip("u")], collections: ["Someday"] })).toEqual(["collection:With friends", "trip:u"]);
});

test("a fingerprint depends on content, not on the order of fields or on missing ones", () => {
  expect(print({ a: 1, b: [{ c: 2, d: undefined }] })).toBe(print({ b: [{ c: 2 }], a: 1 }));
  expect(print({ a: 1 })).not.toBe(print({ a: "1" }));
  expect(print([1, 2])).not.toBe(print([2, 1]));
  expect(print(undefined)).toBeUndefined();
});

test("lists that didn't change stay the very same object, and new things slot in by date", () => {
  const old = trip("old", { createdAt: "2026-01-01T00:00:00.000Z" }),
    middle = trip("middle", { createdAt: "2026-02-01T00:00:00.000Z" }),
    recent = trip("recent", { createdAt: "2026-03-01T00:00:00.000Z" }),
    here: Library = { ...blank, trips: [recent, old], saved: [place("goa")] };
  const same = putTogether(here, takeApart(here));
  for (const k of Object.keys(here) as (keyof Library)[]) expect(same[k], k).toBe(here[k]);
  const grown = putTogether(here, takeApart({ ...here, trips: [middle, recent, old] }));
  expect(grown.trips.map((t) => t.id)).toEqual(["recent", "middle", "old"]);
  expect(grown.saved).toBe(here.saved);
});

/*
 * The check that matters most: whatever a handful of devices do, in whatever order, every edit is still somewhere at the end
 * and everyone sees the same thing. The changes are random, but the seed is fixed so a failure can be repeated.
 */
test("three devices editing at random all end up the same, with nothing lost", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const roll = dice(seed);
    let account: Library = blank;
    const devices = [0, 1, 2].map(() => ({ lib: blank, seen: START }));
    const kept = new Set<string>(),
      story: string[] = [];
    /** Someone has seen this version and chosen to replace or delete it. The copy made after a clash counts as that version. */
    const replaced = (title: string) => kept.delete(title.replace(" (other version)", ""));
    /** One round of what the sync engine does: merge, then agree on the result. */
    const sync = (i: number) => {
      const d = devices[i],
        all = merge(takeApart(d.lib), takeApart(account), d.seen);
      d.lib = putTogether(d.lib, all);
      account = putTogether(account, all);
      d.seen = printAll(all);
      story.push(`${i} syncs`);
    };
    let n = 0,
      clock = 0;
    for (let step = 0; step < 40; step++) {
      const i = roll(3),
        d = devices[i],
        now = new Date(Date.UTC(2026, 5, 1, 0, 0, clock++)).toISOString(),
        t = d.lib.trips[roll(Math.max(1, d.lib.trips.length))];
      switch (roll(6)) {
        case 0: {
          const mark = `new ${n++}`;
          d.lib = { ...d.lib, trips: [trip(`t${n}`, { title: mark, createdAt: now, updatedAt: now }), ...d.lib.trips] };
          kept.add(mark);
          story.push(`${i} makes ${mark}`);
          break;
        }
        case 1:
        case 2:
          if (t) {
            // Only the newest text of each line of edits has to survive.
            const mark = `edit ${n++}`;
            d.lib = {
              ...d.lib,
              trips: d.lib.trips.map((x) => (x === t ? { ...x, title: mark, updatedAt: now } : x)),
            };
            replaced(t.title);
            kept.add(mark);
            story.push(`${i} turns "${t.title}" into ${mark}`);
          }
          break;
        case 3:
          if (t && roll(3) === 0) {
            d.lib = { ...d.lib, trips: d.lib.trips.filter((x) => x !== t) };
            replaced(t.title);
            story.push(`${i} deletes "${t.title}"`);
          }
          break;
        default:
          sync(i);
      }
    }
    for (let round = 0; round < 3; round++) devices.forEach((_, i) => sync(i));
    const end = titles(account);
    for (const d of devices) expect(titles(d.lib), `seed ${seed}`).toEqual(end);
    for (const mark of kept)
      expect(
        end.some((x) => x.startsWith(mark)),
        `seed ${seed} lost "${mark}"\n${story.join("\n")}\nend: ${end.join(", ")}`,
      ).toBe(true);
  }
});

test("outings travel too", () => {
  const o: Outing = {
    id: "out-1",
    kind: "nearby",
    title: "A few hours in Pune",
    city: "pune",
    steps: [{ title: "Walk", note: "", cost: 0 }],
    total: 0,
    people: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  expect(join({ outings: [o] }, {}).outings).toEqual([o]);
  expect(join({}, { outings: [o] }).outings).toEqual([o]);
  expect(join({ outings: [] }, { outings: [o] }, agreed({ outings: [o] })).outings).toEqual([]);
});
