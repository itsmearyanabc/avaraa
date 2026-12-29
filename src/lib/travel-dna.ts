import type { ArtName } from "@/components/brand/art";
import { destinations } from "@/data/destinations";
import type { Destination, Mood, Preferences, StayTier, TravelDNA } from "@/types";
import type { Rhythm } from "./planner/generate";

/** What a comfort setting means for the stays a plan uses. */
export const tierOf = (comfort: number): StayTier => (comfort < 34 ? "budget" : comfort < 67 ? "mid" : "comfort");
/** What pace and planning mean for a day: how many things go in it, and whether afternoons are left open. */
export const rhythmOf = (d: TravelDNA): Rhythm => ({
  perDay: d.pace < 34 ? 2 : d.pace < 67 ? 3 : 4,
  openAfternoons: d.planning < 34,
});

/** The four questions. `says` spells out exactly what each setting changes in a plan. */
export const strands: {
  id: keyof TravelDNA;
  label: string;
  low: string;
  high: string;
  colour: string;
  says: (n: number) => string;
}[] = [
  {
    id: "pace",
    label: "Pace",
    low: "Long lunches",
    high: "Out by sunrise",
    colour: "#ff7248",
    says: (n) =>
      n < 34 ? "Two things a day, at most" : n < 67 ? "Up to three things a day" : "As much as fits in a day",
  },
  {
    id: "crowd",
    label: "Company",
    low: "Empty beaches",
    high: "Where the noise is",
    colour: "#43d9c5",
    says: (n) => (n < 34 ? "Quiet places first" : n < 67 ? "A bit of both" : "Lively places first"),
  },
  {
    id: "comfort",
    label: "Comfort",
    low: "A bunk is fine",
    high: "Crisp sheets, please",
    colour: "#ffd65a",
    says: (n) => ({ budget: "Simple stays", mid: "Comfortable stays", comfort: "Treat-yourself stays" })[tierOf(n)],
  },
  {
    id: "planning",
    label: "Planning",
    low: "We'll see",
    high: "There's a spreadsheet",
    colour: "#ccfb48",
    says: (n) => (n < 34 ? "Afternoons left open" : n < 67 ? "A plan with some slack" : "Every part of the day filled"),
  },
];

/** A nickname for the way someone travels. The noun comes from pace and company, the adjective from comfort and planning. */
export function persona(d: TravelDNA): { name: string; line: string; art: ArtName } {
  const fast = d.pace >= 50,
    loud = d.crowd >= 50,
    soft = d.comfort > 55,
    planned = d.planning >= 50;
  const adjective = soft ? (planned ? "Well-packed" : "Room-service") : planned ? "Early-bus" : "Barefoot";
  const [noun, art, line]: [string, ArtName, string] = fast
    ? loud
      ? ["Encore Chaser", "party", "First on the road and last off the dance floor."]
      : ["Trail Starter", "mountains", "Up before the birds, and halfway up something by breakfast."]
    : loud
      ? ["Café Regular", "food", "Finds one good table and lets the whole town walk past it."]
      : ["Hammock Dweller", "palm", "Needs shade, a book and absolutely no announcements."];
  const tail = soft
    ? planned
      ? "Has the good room booked."
      : "Will sort out the room later, and it will be a nice one."
    : planned
      ? "Knows which bus, and which seat."
      : "Packs light and decides at the station.";
  return { name: `${adjective} ${noun}`, line: `${line} ${tail}`, art };
}

/** Places that match a profile, best first. Uses the moods someone picked and how much company they like. */
export function matches(p: Pick<Preferences, "moods" | "dna">, month: number, n = 3): Destination[] {
  const want = new Set<Mood>(p.moods);
  if (!want.size) {
    want.add(p.dna.pace >= 50 ? "wild" : "peace");
    want.add(p.dna.crowd >= 50 ? "party" : "beach");
  }
  const score = (d: Destination) =>
    d.moods.reduce((a, m, i) => a + (want.has(m) ? 3 - i * 0.5 : 0), 0) +
    (d.bestMonths.includes(month) ? 1 : 0) +
    ((d.moods.includes("peace") ? 1 : 0) - (d.moods.includes("party") ? 1 : 0)) * ((50 - p.dna.crowd) / 30);
  return [...destinations].sort((a, b) => score(b) - score(a)).slice(0, n);
}
