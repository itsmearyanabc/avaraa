import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import type { Budget, INR, LatLng, StayTier, Trip } from "@/types";
import { km, roadKm } from "./geo";

const ISLAND = new Set(["andaman"]);
/** Places people normally reach by air, even from cities that look close on a map. */
const FLY_IN = new Set(["andaman", "ladakh", "meghalaya"]);
export function travelLeg(
  a: LatLng,
  b: LatLng,
  flyOnly = false,
): { mode: "Flight" | "Train or bus" | "Road"; km: number; hours: number; cost: INR } {
  const d = roadKm(a, b);
  if (flyOnly || d > 1150)
    return {
      mode: "Flight",
      km: Math.round(km(a, b) / 10) * 10,
      hours: Math.round((km(a, b) / 650 + 2.5) * 2) / 2,
      cost: Math.round((2600 + km(a, b) * 2.1) / 100) * 100,
    };
  if (d > 260)
    return { mode: "Train or bus", km: d, hours: Math.round((d / 48) * 2) / 2, cost: Math.round((d * 1.75) / 50) * 50 };
  return { mode: "Road", km: d, hours: Math.round((d / 42) * 2) / 2, cost: Math.round((d * 2.6) / 50) * 50 };
}
export const legTo = (from: string, slug: string) => {
  const d = destinationBySlug(slug)!;
  return travelLeg(cityById(from).coords, d.coords, FLY_IN.has(slug));
};

/** Share of a destination's per-day figure. Activities are priced individually, so they are not included here. */
const SPLIT = { stay: 0.5, food: 0.3, local: 0.2 };
export const tierLabel: Record<StayTier, string> = {
  budget: "Hostels and homestays",
  mid: "Comfortable stays",
  comfort: "Treat yourself",
};

export function computeBudget(t: Trip): Budget {
  const n = Math.max(1, t.travellers),
    stops = [...new Set(t.days.map((d) => d.destination))];
  let stay = 0,
    food = 0,
    local = 0,
    activities = 0,
    travel = 0;
  t.days.forEach((day, i) => {
    const p = destinationBySlug(day.destination)?.perDay[t.tier] ?? 0;
    if (i < t.days.length - 1) stay += p * SPLIT.stay * n * (n === 1 ? 1.15 : 1);
    food += p * SPLIT.food * n;
    local += p * SPLIT.local * n;
    for (const it of day.items) activities += it.cost * n;
  });
  if (stops.length) {
    const pts = stops.map((s) => destinationBySlug(s)!);
    travel += legTo(t.from, stops[0]).cost;
    for (let i = 1; i < pts.length; i++)
      travel += travelLeg(
        pts[i - 1].coords,
        pts[i].coords,
        ISLAND.has(pts[i].slug) || ISLAND.has(pts[i - 1].slug),
      ).cost;
    travel += legTo(t.from, stops.at(-1)!).cost;
    travel *= n;
  }
  const r = (x: number) => Math.round(x / 50) * 50,
    nights = Math.max(0, t.days.length - 1);
  const lines: Budget["lines"] = [
    {
      key: "travel",
      label: "Getting there and back",
      amount: r(travel),
      basis: `From ${cityById(t.from).name}, ${n} × return`,
    },
    {
      key: "stay",
      label: "Stay",
      amount: r(stay),
      basis: `${nights} ${nights === 1 ? "night" : "nights"}, ${tierLabel[t.tier].toLowerCase()}`,
    },
    { key: "food", label: "Food", amount: r(food), basis: `${t.days.length} days of eating well` },
    { key: "local", label: "Getting around", amount: r(local), basis: "Scooters, autos, local cabs" },
    { key: "activities", label: "Things to do", amount: r(activities), basis: "Sum of your plan" },
  ];
  const total = lines.reduce((s, l) => s + l.amount, 0);
  return {
    lines,
    total,
    perPerson: Math.round(total / n),
    limit: t.budget,
    left: t.budget === undefined ? undefined : t.budget - total,
  };
}

/** Quick estimate for a destination page, before there is an itinerary to add up. */
export function roughCost({
  from,
  slug,
  days,
  tier,
  people,
}: {
  from: string;
  slug: string;
  days: number;
  tier: StayTier;
  people: number;
}) {
  const d = destinationBySlug(slug)!,
    leg = legTo(from, slug),
    day = d.perDay[tier],
    nights = Math.max(0, days - 1),
    r = (x: number) => Math.round(x / 50) * 50;
  const paid = d.activities.reduce((s, a) => s + a.cost, 0) / d.activities.length;
  const lines: Budget["lines"] = [
    {
      key: "travel",
      label: "Getting there and back",
      amount: r(leg.cost * 2 * people),
      basis: `${leg.mode} from ${cityById(from).name}, about ${leg.km} km each way`,
    },
    {
      key: "stay",
      label: "Stay",
      amount: r(day * SPLIT.stay * nights * people),
      basis: `${nights} ${nights === 1 ? "night" : "nights"}, ${tierLabel[tier].toLowerCase()}`,
    },
    { key: "food", label: "Food", amount: r(day * SPLIT.food * days * people), basis: "Three meals and a snack" },
    {
      key: "local",
      label: "Getting around",
      amount: r(day * SPLIT.local * days * people),
      basis: "Scooters, autos, local cabs",
    },
    { key: "activities", label: "Things to do", amount: r(paid * 1.6 * days * people), basis: "One or two a day" },
  ];
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0), leg };
}
