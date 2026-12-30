import type { ArtName } from "@/components/brand/art";
import { destinationBySlug } from "@/data/destinations";
import type { Mood, Trip, TripType } from "@/types";
import { addDays, isoDay, parseDay, uid } from "./format";
import { stageOf } from "./trip-stage";

/*
 * Where someone has been, worked out from their own trips. Nothing here is stored, so it can never disagree with the
 * trips themselves. A trip counts once its last day has passed or its owner marks it completed. Money never counts.
 */

/** The last day of a trip, or undefined for one without dates. */
export const lastDay = (t: Trip) =>
  t.startDate ? isoDay(addDays(parseDay(t.startDate), Math.max(t.days.length, 1) - 1)) : undefined;

/** Finished trips, oldest first. Trips without dates come before the rest, in the order they were made. */
export const finished = (trips: Trip[], today = new Date()) =>
  trips
    .filter((t) => stageOf(t, today) === "completed")
    .sort((a, b) => (lastDay(a) ?? "").localeCompare(lastDay(b) ?? "") || a.createdAt.localeCompare(b.createdAt));

const places = (done: Trip[]) => [...new Set(done.flatMap((t) => t.destinations))];
const states = (done: Trip[]) => [...new Set(places(done).map((p) => destinationBySlug(p)!.state))];
export const totals = (done: Trip[]) => ({
  trips: done.length,
  days: done.reduce((n, t) => n + t.days.length, 0),
  places: places(done).length,
  states: states(done).length,
});

const calling = (done: Trip[], mood: Mood) =>
  places(done).filter((p) => destinationBySlug(p)!.moods.includes(mood)).length;
/** How often the most frequent thing in a list turns up. */
const most = (list: string[]) => Math.max(0, ...list.map((x) => list.filter((y) => y === x).length));
const monthOf = (t: Trip) => (t.startDate ? parseDay(t.startDate).getMonth() + 1 : 0);

export interface Badge {
  id: string;
  name: string;
  /** What it takes, as an instruction. */ how: string;
  /** What it says once earned. */ won: string;
  art: ArtName;
  colour: string;
  need: number;
  have: (done: Trip[]) => number;
}
const BADGES: Badge[] = [
  {
    id: "first",
    name: "Out the door",
    how: "Finish your first trip",
    won: "The first one is the hardest to leave for.",
    art: "backpack",
    colour: "#ff7248",
    need: 1,
    have: (d) => d.length,
  },
  {
    id: "weekender",
    name: "Back by Monday",
    how: "Finish three trips of three days or fewer",
    won: "Nobody at work suspected a thing.",
    art: "tent",
    colour: "#ffd65a",
    need: 3,
    have: (d) => d.filter((t) => t.days.length <= 3).length,
  },
  {
    id: "long",
    name: "Out of office",
    how: "Stay away for seven days in one trip",
    won: "A whole week. The plants survived.",
    art: "suitcase",
    colour: "#43d9c5",
    need: 7,
    have: (d) => Math.max(0, ...d.map((t) => t.days.length)),
  },
  {
    id: "beach",
    name: "Salt in the hair",
    how: "Visit three places by the sea",
    won: "There's still sand in that bag.",
    art: "umbrella",
    colour: "#a7e1f4",
    need: 3,
    have: (d) => calling(d, "beach"),
  },
  {
    id: "hills",
    name: "Thin air",
    how: "Visit three places in the mountains",
    won: "Worth every hairpin bend.",
    art: "mountains",
    colour: "#43d9c5",
    need: 3,
    have: (d) => calling(d, "mountains"),
  },
  {
    id: "solo",
    name: "Table for one",
    how: "Finish a solo trip",
    won: "Good company, as it turns out.",
    art: "compass",
    colour: "#ffd65a",
    need: 1,
    have: (d) => d.filter((t) => t.travellers === 1).length,
  },
  {
    id: "crew",
    name: "Out of the group chat",
    how: "Finish a trip with four or more people",
    won: "Everyone said yes, and everyone came.",
    art: "camera",
    colour: "#ff7248",
    need: 1,
    have: (d) => d.filter((t) => t.travellers >= 4).length,
  },
  {
    id: "stops",
    name: "One more stop",
    how: "See two places in a single trip",
    won: "You were nearby anyway.",
    art: "road",
    colour: "#a7e1f4",
    need: 2,
    have: (d) => Math.max(0, ...d.map((t) => new Set(t.destinations).size)),
  },
  {
    id: "monsoon",
    name: "Wet socks",
    how: "Travel between June and September",
    won: "Everything was green, including the towels.",
    art: "wild",
    colour: "#43d9c5",
    need: 1,
    have: (d) => d.filter((t) => monthOf(t) >= 6 && monthOf(t) <= 9).length,
  },
  {
    id: "again",
    name: "The usual, please",
    how: "Go back to a place you've been",
    won: "They remembered your order.",
    art: "food",
    colour: "#ffd65a",
    need: 2,
    have: (d) => most(d.flatMap((t) => [...new Set(t.destinations)])),
  },
  {
    id: "year",
    name: "Leave balance: nil",
    how: "Finish three trips in one year",
    won: "Used every single day of it.",
    art: "sun",
    colour: "#ff7248",
    need: 3,
    have: (d) => most(d.flatMap((t) => (t.startDate ? [t.startDate.slice(0, 4)] : []))),
  },
  {
    id: "states",
    name: "State of mind",
    how: "Visit five states or territories",
    won: "Five of them, and an opinion on every breakfast.",
    art: "boat",
    colour: "#a7e1f4",
    need: 5,
    have: (d) => states(d).length,
  },
];

export interface Earned extends Omit<Badge, "have"> {
  have: number;
  /** The trip that earned it. Undefined while it's still ahead. */ by?: Trip;
}
/** Every badge, with how far along it is and the trip that earned it. `done` is oldest first. */
export const badges = (done: Trip[]): Earned[] =>
  BADGES.map(({ have, ...b }) => ({
    ...b,
    have: Math.min(have(done), b.need),
    by: done.find((_, i) => have(done.slice(0, i + 1)) >= b.need),
  }));

const TIERS = [
  { from: 0, name: "Still packing", line: "The bag is out. That counts for something." },
  { from: 1, name: "Wanderer", line: "One stamp in, and already looking at maps." },
  { from: 3, name: "Window seat", line: "Knows which side of the train has the view." },
  { from: 6, name: "Trail regular", line: "Has a favourite dhaba on at least two highways." },
  { from: 10, name: "Full Awaara", line: "Home is where the bag gets repacked." },
];
/** A name for how much someone has been out, and how many trips there are to the next one. */
export function tier(trips: number) {
  const at = TIERS.findLastIndex((t) => trips >= t.from),
    next = TIERS[at + 1];
  return { ...TIERS[at], level: at, of: TIERS.length - 1, next, left: next ? next.from - trips : 0 };
}

/** A trip somebody took before Avara, or without it. Its days are left blank, because only they know what they did. */
export function pastTrip(v: {
  place: string;
  startDate: string;
  days: number;
  travellers: number;
  from: string;
}): Trip {
  const d = destinationBySlug(v.place)!,
    at = new Date().toISOString();
  const type: TripType = v.travellers === 1 ? "solo" : v.travellers === 2 ? "couple" : "friends";
  return {
    id: uid("trip"),
    title: `${d.name}, ${parseDay(v.startDate).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`,
    from: v.from,
    destinations: [v.place],
    startDate: v.startDate,
    travellers: v.travellers,
    type,
    tier: "mid",
    days: Array.from({ length: v.days }, () => ({
      id: uid("day"),
      destination: v.place,
      title: `In ${d.name}`,
      items: [],
    })),
    notes: [],
    packed: [],
    status: "completed",
    shared: false,
    // Its costs are Avara's estimates, not what was spent.
    provenance: "demo",
    createdAt: at,
    updatedAt: at,
  };
}
