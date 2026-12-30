import type { Subject } from "@/lib/share-card";
import { destinationBySlug } from "@/data/destinations";
import { parseDay, plural } from "@/lib/format";
import { tier, totals, type Earned } from "@/lib/travels";
import type { Trip } from "@/types";

/** Only what is fine for strangers to read: the place, the month and how many days. */
export function tripSubject(t: Trip): Subject {
  const d = destinationBySlug(t.destinations[0])!,
    when = t.startDate && parseDay(t.startDate).toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    names = t.destinations.slice(0, 3).map((s) => destinationBySlug(s)!.name);
  return {
    kind: "trip",
    title: names.join(" + "),
    facts: [plural(t.days.length, "day"), when].filter(Boolean).join(", "),
    photo: d.photos[0],
    place: d.name,
    stamp: t.startDate ? t.startDate.slice(0, 4) : "BEEN THERE",
    caption: d.note,
  };
}
export const badgeSubject = (b: Earned): Subject => ({
  kind: "badge",
  title: b.name,
  line: b.won,
  art: b.art,
  colour: b.colour,
});
export function totalsSubject(done: Trip[]): Subject {
  const n = totals(done),
    t = tier(n.trips);
  return {
    kind: "totals",
    title: t.name,
    line: t.line,
    art: "suitcase",
    numbers: [
      [n.trips, n.trips === 1 ? "trip" : "trips"],
      [n.days, n.days === 1 ? "day away" : "days away"],
      [n.places, n.places === 1 ? "place" : "places"],
      [n.states, n.states === 1 ? "state" : "states"],
    ],
  };
}
