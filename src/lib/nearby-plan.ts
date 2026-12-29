import type { Interest, NearbyExperience } from "@/types";
import { SLOTS } from "./planner/generate";

export const TIMES = [
  { id: "2", label: "Two hours", hours: 2 },
  { id: "4", label: "Half a day", hours: 5 },
  { id: "9", label: "Full day", hours: 9 },
] as const;
export const SPENDS = [
  { id: "500", label: "Under ₹500", max: 500 },
  { id: "1000", label: "Under ₹1,000", max: 1000 },
  { id: "2000", label: "Under ₹2,000", max: 2000 },
] as const;
export type TimeId = (typeof TIMES)[number]["id"];
export type SpendId = (typeof SPENDS)[number]["id"];

/** Small, repeatable shuffle so the same seed always gives the same outing. */
const shuffled = <T>(a: T[], seed: number) => {
  let n = seed * 7919 + 17;
  return a
    .map((x) => ({ x, k: (n = (n * 48271) % 2147483647) }))
    .sort((p, q) => p.k - q.k)
    .map((v) => v.x);
};

/** String experiences together so the whole outing fits the time and the money, one per part of the day. */
export function outing(
  pool: NearbyExperience[],
  limit: { hours: number; cost: number; interests?: Interest[] },
  seed = 0,
) {
  const want = limit.interests ?? [];
  const order = shuffled(pool, seed + 1).sort(
    (a, b) => b.interests.filter((i) => want.includes(i)).length - a.interests.filter((i) => want.includes(i)).length,
  );
  const picks: NearbyExperience[] = [];
  let hours = 0,
    cost = 0;
  // Short outings stay in neighbouring parts of the day. Nobody wants breakfast, then a gap, then midnight.
  const near = (n: NearbyExperience) =>
    limit.hours > 6 || picks.every((p) => Math.abs(SLOTS.indexOf(p.slot) - SLOTS.indexOf(n.slot)) === 1);
  for (const n of order) {
    if (!near(n) || picks.some((p) => p.slot === n.slot) || hours + n.hours > limit.hours || cost + n.cost > limit.cost)
      continue;
    picks.push(n);
    hours += n.hours;
    cost += n.cost;
    if (picks.length === 4) break;
  }
  picks.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));
  return { picks, hours, cost };
}
