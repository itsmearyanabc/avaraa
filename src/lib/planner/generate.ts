import { destinationBySlug, destinations } from "@/data/destinations";
import { computeBudget, legTo, travelLeg } from "@/lib/budget";
import { cityById, DEFAULT_CITY } from "@/data/cities";
import { hours, uid } from "@/lib/format";
import type { Activity, Destination, ItineraryDay, ItineraryItem, Mood, Slot, StayTier, Trip, TripType } from "@/types";

export const SLOTS: Slot[] = ["morning", "afternoon", "evening", "night"];
const MOOD_KIND: Record<Mood, Activity["kind"][]> = {
  beach: ["water", "chill"],
  mountains: ["nature", "adventure"],
  date: ["food", "chill", "culture"],
  wild: ["adventure", "nature"],
  party: ["nightlife", "food"],
  road: ["nature", "adventure"],
  food: ["food", "culture"],
  peace: ["chill", "nature"],
};
export const toItem = (a: Activity): ItineraryItem => ({
  id: uid("it"),
  activityId: a.id,
  title: a.title,
  kind: a.kind,
  slot: a.slot,
  hours: a.hours,
  cost: a.cost,
  note: a.note,
  coords: a.coords,
});
export const sortItems = (items: ItineraryItem[]) =>
  items
    .map((x, i) => ({ x, i }))
    .sort((a, b) => SLOTS.indexOf(a.x.slot) - SLOTS.indexOf(b.x.slot) || a.i - b.i)
    .map((v) => v.x);

function ranked(d: Destination, moods: Mood[], used: Set<string>) {
  const want = new Set(moods.flatMap((m) => MOOD_KIND[m]));
  return d.activities
    .filter((a) => !used.has(a.id))
    .map((a, i) => ({ a, s: (want.has(a.kind) ? 0 : 3) + i * 0.35 }))
    .sort((x, y) => x.s - y.s)
    .map((x) => x.a);
}
const transit = (title: string, slot: Slot, h: number, note: string): ItineraryItem => ({
  id: uid("it"),
  title,
  kind: "transit",
  slot,
  hours: h,
  cost: 0,
  note,
});

export function fillDay(
  d: Destination,
  moods: Mood[],
  used: Set<string>,
  slots: Slot[] = SLOTS,
  perDay = 3,
): ItineraryItem[] {
  const out: ItineraryItem[] = [];
  let h = 0;
  for (const s of slots) {
    if (out.length >= perDay) break;
    const a = ranked(d, moods, used).find((x) => x.slot === s && h + x.hours <= 10);
    if (a) {
      used.add(a.id);
      out.push(toItem(a));
      h += a.hours;
    }
  }
  if (!out.length) {
    const a = ranked(d, moods, used)[0];
    if (a) {
      used.add(a.id);
      out.push(toItem(a));
    }
  }
  return sortItems(out);
}
const DAY_TITLES = [
  "Get in, breathe out",
  "Go see it properly",
  "The slow one",
  "One more adventure",
  "Off the main road",
  "Follow your appetite",
  "Nothing before ten",
  "A long lunch day",
];

/** How someone likes to travel, taken from Travel DNA when personalising is switched on. */
export interface Rhythm {
  perDay: number;
  openAfternoons: boolean;
}
export interface GenerateInput {
  rhythm?: Rhythm;
  destinations: string[];
  days?: number;
  from?: string;
  budget?: number;
  travellers?: number;
  type?: TripType;
  moods?: Mood[];
  startDate?: string;
  tier?: StayTier;
  id?: string;
}
export function generateTrip(g: GenerateInput): Trip {
  const ds = g.destinations.map((s) => destinationBySlug(s)).filter((x): x is Destination => !!x),
    first = ds[0] ?? destinations[0],
    stops = ds.length ? ds : [first];
  const n = Math.max(stops.length, g.days ?? Math.max(first.days[0], stops.length * 2)),
    from = g.from ?? DEFAULT_CITY,
    moods = g.moods?.length ? g.moods : first.moods;
  const used = new Set<string>(),
    days: ItineraryDay[] = [],
    full = g.rhythm?.openAfternoons ? SLOTS.filter((s) => s !== "afternoon") : SLOTS,
    perDay = g.rhythm?.perDay ?? 3;
  for (let i = 0; i < n; i++) {
    const k = Math.min(stops.length - 1, Math.floor((i * stops.length) / n)),
      d = stops[k],
      prev = i > 0 ? days[i - 1].destination : null,
      moved = prev && prev !== d.slug;
    let items: ItineraryItem[];
    if (i === 0) {
      const l = legTo(from, d.slug);
      items =
        n === 1 && l.hours > 4
          ? fillDay(d, moods, used)
          : [
              transit(`${cityById(from).name} to ${d.name}`, "morning", l.hours, `${l.mode}, about ${l.km} km`),
              ...fillDay(d, moods, used, ["evening", "night"], 2),
            ];
    } else if (moved) {
      const l = travelLeg(destinationBySlug(prev)!.coords, d.coords, d.slug === "andaman" || prev === "andaman");
      items = [
        transit(`${destinationBySlug(prev)!.name} to ${d.name}`, "morning", l.hours, `${l.mode}, about ${l.km} km`),
        ...fillDay(d, moods, used, ["evening", "night"], 2),
      ];
    } else if (i === n - 1) {
      const l = legTo(from, d.slug);
      items = [
        ...fillDay(d, moods, used, ["morning"], 1),
        transit(`Head home to ${cityById(from).name}`, "evening", l.hours, `${l.mode}, about ${l.km} km`),
      ];
    } else items = fillDay(d, moods, used, full, perDay);
    days.push({
      id: uid("day"),
      destination: d.slug,
      title: i === n - 1 && n > 1 ? "Last swim, last snack, home" : DAY_TITLES[i % DAY_TITLES.length],
      items,
    });
  }
  if (n > 1 && !["beach"].some((m) => first.moods.includes(m as Mood))) days[n - 1].title = "One last look, then home";
  const now = new Date().toISOString(),
    travellers = g.travellers ?? 1;
  const base: Trip = {
    id: g.id ?? uid("trip"),
    title: titleFor(stops, n),
    from,
    destinations: stops.map((s) => s.slug),
    startDate: g.startDate,
    travellers,
    type: g.type ?? "solo",
    budget: g.budget,
    tier: g.tier ?? "mid",
    days,
    notes: [],
    packed: [],
    status: "draft",
    shared: false,
    provenance: "demo",
    createdAt: now,
    updatedAt: now,
  };
  if (g.tier || g.budget === undefined) return base;
  for (const tier of ["comfort", "mid", "budget"] as const) {
    const t = { ...base, tier };
    if (computeBudget(t).total <= g.budget) return t;
  }
  // Thin the plan out only if that actually gets it under budget. Otherwise keep a full plan and be honest about the gap.
  const simple = { ...base, tier: "budget" as const },
    trimmed = trimToBudget(simple);
  return (computeBudget(trimmed).left ?? 0) >= 0 ? trimmed : simple;
}
export const titleFor = (s: { name: string }[], n: number) =>
  `${n} ${n === 1 ? "day" : "days"} in ${s.map((d) => d.name).join(" & ")}`;

/** Work through the priciest activities, swapping each for something cheaper at the same time of day, or dropping it if the day has other plans. */
export function trimToBudget(t: Trip): Trip {
  let trip = t;
  const fixed = new Set<string>();
  for (let guard = 0; guard < 40; guard++) {
    if ((computeBudget(trip).left ?? 0) >= 0) break;
    const worst = trip.days
      .flatMap((d) => d.items.filter((i) => i.cost > 0 && !fixed.has(i.id)).map((i) => ({ d, i })))
      .sort((a, b) => b.i.cost - a.i.cost)[0];
    if (!worst) break;
    const used = new Set(trip.days.flatMap((d) => d.items.map((i) => i.activityId)));
    const cheaper = destinationBySlug(worst.d.destination)!
      .activities.filter((a) => a.slot === worst.i.slot && !used.has(a.id) && a.cost <= worst.i.cost / 2)
      .sort((a, b) => a.cost - b.cost)[0];
    const alone = worst.d.items.filter((i) => i.kind !== "transit").length < 2;
    if (!cheaper && alone) {
      fixed.add(worst.i.id);
      continue;
    }
    trip = {
      ...trip,
      days: trip.days.map((d) =>
        d.id !== worst.d.id
          ? d
          : {
              ...d,
              items: cheaper
                ? d.items.map((i) => (i.id === worst.i.id ? toItem(cheaper) : i))
                : d.items.filter((i) => i.id !== worst.i.id),
            },
      ),
    };
  }
  return trip;
}

export interface SuggestInput {
  /** Gentle nudges from someone's profile. Never outweigh what they asked for. */ lean?: {
    moods: Mood[];
    crowd: number;
    usual?: number;
  };
  rhythm?: Rhythm;
  moods?: Mood[];
  days?: number;
  budget?: number;
  from?: string;
  travellers?: number;
  month?: number;
  exclude?: string[];
}
export function suggest(q: SuggestInput, count = 3) {
  const from = q.from ?? DEFAULT_CITY,
    n = q.travellers ?? 1,
    month = q.month ?? new Date().getMonth() + 1;
  return destinations
    .filter((d) => !q.exclude?.includes(d.slug))
    .map((d) => {
      const days = q.days ?? d.days[0],
        leg = legTo(from, d.slug);
      // Price the plan we would actually draw up, so the figure does not jump when it is picked.
      const estimate = computeBudget(
        generateTrip({
          destinations: [d.slug],
          days,
          from,
          budget: q.budget,
          travellers: n,
          moods: q.moods,
          rhythm: q.rhythm,
        }),
      ).total;
      const hits = (q.moods ?? []).filter((m) => d.moods.includes(m));
      // Someone who asks for a beach should get a beach, however far away it is.
      let s = q.moods?.length && !hits.length ? -20 : hits.reduce((a, m) => a + 4 - d.moods.indexOf(m) * 0.6, 0);
      if (q.lean) {
        if (q.lean.moods.some((m) => d.moods.slice(0, 2).includes(m))) s += 1.4;
        const quiet = (d.moods.includes("peace") ? 1 : 0) - (d.moods.includes("party") ? 1 : 0);
        s += quiet * ((50 - q.lean.crowd) / 50) * 1.2;
        const usual = (q.lean.usual ?? 0) * n;
        if (usual && !q.budget && estimate > usual) s -= 0.5 + 1.5 * Math.min(2, estimate / usual - 1);
      }
      if (d.bestMonths.includes(month)) s += 1.5;
      else s -= 2;
      if (q.budget) s += estimate <= q.budget ? 1.5 : -5 * Math.min(2, estimate / q.budget - 1) - 2;
      if (days < d.days[0]) s -= 1.5 * (d.days[0] - days);
      // A short trip should not be spent in transit or start with a flight. Overnight trains and buses cost sleep, not daylight.
      const awake = leg.mode === "Train or bus" ? Math.max(2, leg.hours - 8) : leg.hours;
      s -= ((awake * 2) / (days * 14)) * 5 + leg.cost / (days <= 3 ? 1100 : 2400);
      const reason = `${d.line} ${d.bestMonths.includes(month) ? "In season now" : "Off-season, so quieter"}. ${leg.mode} from ${cityById(from).name}, about ${hours(leg.hours)}.`;
      return { slug: d.slug, score: s, estimate, reason };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
