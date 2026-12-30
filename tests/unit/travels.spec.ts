import { expect, test } from "@playwright/test";
import { badges, finished, pastTrip, tier, totals } from "@/lib/travels";
import { visitToNote } from "@/store/visits";
import { DEFAULTS } from "@/data/defaults";
import type { Trip } from "@/types";

const NOW = new Date(2026, 11, 31);
const went = (place: string, startDate: string, days = 3, travellers = 2, over: Partial<Trip> = {}): Trip => ({
  ...pastTrip({ place, startDate, days, travellers, from: "delhi" }),
  ...over,
});
const earned = (trips: Trip[]) => badges(finished(trips, NOW)).flatMap((b) => (b.by ? [b.id] : []));

test("only trips that are over count, oldest first", () => {
  const done = finished(
    [
      went("goa", "2026-12-01"),
      went("coorg", "2026-12-30", 3, 2, { status: "upcoming" }), // Ends tomorrow.
      went("kasol", "2026-12-28", 3, 2, { status: "upcoming" }), // Ended yesterday, and nobody had to say so.
      went("manali", "2025-01-10", 3, 2, { status: "draft" }),
      went("hampi", "2025-03-01"),
    ],
    NOW,
  );
  expect(done.map((t) => t.destinations[0])).toEqual(["hampi", "goa", "kasol"]);
  expect(totals(done)).toEqual({ trips: 3, days: 9, places: 3, states: 3 });
});

test("a place visited twice is one place, and earns the badge for going back", () => {
  const trips = [went("goa", "2024-01-01"), went("goa", "2025-01-01")];
  expect(totals(finished(trips, NOW))).toMatchObject({ trips: 2, places: 1, states: 1 });
  expect(earned(trips.slice(0, 1))).not.toContain("again");
  expect(earned(trips)).toContain("again");
});

test("a badge remembers the trip that earned it, and shows how far along it is before that", () => {
  const trips = [went("goa", "2024-01-01"), went("varkala", "2024-06-05"), went("gokarna", "2025-02-01")];
  const beach = (list: Trip[]) => badges(finished(list, NOW)).find((b) => b.id === "beach")!;
  expect(beach(trips.slice(0, 2))).toMatchObject({ have: 2, need: 3, by: undefined });
  expect(beach(trips).by?.id).toBe(trips[2].id);
  expect(earned(trips)).toContain("monsoon");
});

test("nobody starts with a badge, and money never comes into it", () => {
  expect(earned([])).toEqual([]);
  const cheap = went("goa", "2025-01-01", 3, 2, { tier: "budget", budget: 1000 }),
    dear = { ...cheap, tier: "comfort" as const, budget: 900_000 };
  expect(earned([cheap])).toEqual(earned([dear]));
});

test("tiers go up with trips and stop at the top", () => {
  expect(tier(0)).toMatchObject({ name: "Still packing", left: 1 });
  expect(tier(2)).toMatchObject({ name: "Wanderer", left: 1 });
  expect(tier(10)).toMatchObject({ name: "Full Awaara", next: undefined, left: 0 });
  expect(tier(40).level).toBe(tier(10).level);
});

test("a trip taken before Avara isn't counted as a plan Avara helped with", () => {
  const note = visitToNote(
    {
      account: { id: "a", name: "Asha", since: "2026-12-01T00:00:00.000Z", seen: {} },
      user: { id: "a", name: "Asha", email: "asha@example.com", provenance: "live" },
      privacy: { ...DEFAULTS.privacy, analytics: true },
      trips: [went("goa", "2019-01-01")],
      saved: [],
    },
    NOW,
  )!;
  expect(note.visit).toMatchObject({ steps: [], trips: [] });
});
