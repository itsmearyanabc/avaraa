/**
 * Invented people for the sample version and for the tests. Nobody here exists, and the numbers describe nothing.
 * The same seed always gives the same people, so a test can load them into a real database and compare.
 */
import {
  addDays,
  daysBetween,
  stepDoc,
  tripDoc,
  visitDocs,
  weekOf,
  type ActivityDoc,
  type TripOutline,
} from "../labels";
import type { Kept, OpenTrip, Person } from "../types";

export interface SamplePerson {
  person: Person;
  activity: ActivityDoc[];
  kept: Kept;
}

const FIRST =
  "Aarohi Kabir Meher Rohan Ananya Zoya Dev Tara Ishaan Nisha Vihaan Priya Farhan Leela Arnav Sanya Joel Diya Yash Ritika Kiran Neha Omkar Pallavi Sameer Trisha Varun Anjali Imran Sneha".split(
    " ",
  );
const LAST =
  "Rao Pillai Sharma D'Souza Khan Bose Iyer Mehta Gill Nair Kulkarni Das Reddy Thapa Joshi Verma Menon Saikia Patel Chawla".split(
    " ",
  );
const CITIES = ["Delhi", "Mumbai", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Kolkata"];
const MOODS = ["beach", "mountains", "date", "wild", "party", "road", "food", "peace"];
const LANGUAGES = ["English", "Hindi", "Hinglish"];
const COMPANY = ["Friends", "Friends", "Friends", "Couple", "Couple", "Solo", "Family", "Group"];
const SAVED: [title: string, kind: string][] = [
  ["Om Beach", "experience"],
  ["Gokarna", "destination"],
  ["Hampi", "destination"],
  ["A fish thali in Assagao", "food"],
  ["Sunrise at Triund", "experience"],
  ["Udaipur", "destination"],
];
/** Most people say yes when they are asked properly. Some don't, and then nothing about their visits is written. */
const SAY_YES = 0.8;
/** How often each place turns up in a sample plan. */
const PULL: [string, number][] = [
  ["goa", 24],
  ["manali", 15],
  ["gokarna", 13],
  ["rishikesh", 11],
  ["udaipur", 8],
  ["varkala", 8],
  ["pondicherry", 6],
  ["kasol", 6],
  ["coorg", 4],
  ["meghalaya", 3],
  ["ladakh", 2],
];
const MORNINGS = ["Walk the beach before the heat", "Breakfast at the corner cafe", "Climb to the viewpoint"];
const EVENINGS = ["Sunset, then dinner nearby", "Market street and something fried", "Live music if it's on"];
const NOTES = [
  "Ask the host about the early check-in.",
  "Ravi is allergic to peanuts, so check the thali place.",
  "Keep the last evening free. Don't tell Mum about the bike.",
];

/** Small repeatable random numbers. */
export function dice(seed: number) {
  let s = seed;
  const roll = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    roll,
    chance: (p: number) => roll() < p,
    from: (min: number, max: number) => min + Math.floor(roll() * (max - min + 1)),
    pick: <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)],
    weighted(list: [string, number][]) {
      let at = roll() * list.reduce((sum, [, w]) => sum + w, 0);
      return list.find(([, w]) => (at -= w) < 0)?.[0] ?? list[0][0];
    },
  };
}

const at = (day: string, hour: number, minute: number) =>
  new Date(`${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:30`);

/** `perWeek` lists how many people join in each week, oldest first. The last one is the week `now` is in. */
export function samplePeople(now: Date, today: string, perWeek: number[]): SamplePerson[] {
  const d = dice(20261230),
    thisWeek = weekOf(today),
    dayOfWeek = daysBetween(thisWeek, today),
    list: SamplePerson[] = [];

  perWeek.forEach((joining, i) => {
    const week = addDays(thisWeek, (i - perWeek.length + 1) * 7),
      current = week === thisWeek,
      count = current ? Math.round((joining * (dayOfWeek + 1)) / 7) : joining;
    for (let n = 0; n < count; n++) {
      const uid = `sample-${String(list.length + 1).padStart(4, "0")}`,
        joined = addDays(week, d.from(0, current ? dayOfWeek : 6)),
        keen = d.roll(),
        counted = d.chance(SAY_YES);

      // Who comes back, week by week. Some never do, and a planner returns more often than a browser.
      const days = new Set([joined]);
      for (let w = 0; ; w++) {
        const start = addDays(weekOf(joined), w * 7);
        if (start > thisWeek) break;
        const stays = w === 0 ? 0.55 : (0.1 + keen * 0.42) * (w < 3 ? 1 : 0.86);
        if (!d.chance(stays)) continue;
        for (let visits = d.from(1, keen > 0.7 ? 4 : 2); visits > 0; visits--) {
          // Fridays to Sundays are when people think about going somewhere.
          const day = addDays(start, d.chance(0.6) ? d.from(4, 6) : d.from(0, 3));
          if (day >= joined && day <= today) days.add(day);
        }
      }
      const visits = [...days].sort(),
        docs = new Map<string, ActivityDoc>();
      const put = (doc: ActivityDoc) => docs.set(doc.id, docs.get(doc.id) ?? doc);
      for (const day of visits)
        visitDocs(day, joined).forEach((doc) => (doc.id === "last" ? docs.set("last", doc) : put(doc)));
      put(stepDoc("join", joined, joined));
      const saves = d.chance(0.34 + keen * 0.45);
      if (saves) put(stepDoc("save", d.pick(visits.slice(0, 2)), joined));

      const trips: OpenTrip[] = [];
      if (d.chance(0.1 + keen * 0.6)) {
        for (let k = 0, plans = keen > 0.8 ? d.from(1, 3) : 1; k < plans; k++) {
          const made = visits[Math.min(visits.length - 1, k * d.from(1, 3) + d.from(0, 2))],
            place = d.weighted(PULL),
            start = d.chance(0.8) ? addDays(made, d.from(3, 40)) : null,
            nights = d.from(1, 5),
            over = start !== null && addDays(start, nights) < today;
          const trip: TripOutline = {
            id: `${uid}-t${k + 1}`,
            places: place === "goa" && d.chance(0.15) ? ["goa", "gokarna"] : [place],
            start,
            nights,
            people: d.pick([1, 2, 2, 2, 3, 4, 4, 5, 6]),
            with: d.pick(COMPANY),
            happened: over && d.chance(0.44),
          };
          put(stepDoc("plan", made, joined));
          docs.set(`trip_${trip.id}`, tripDoc(trip, made));
          if (trip.happened && start) put(stepDoc("went", addDays(start, nights), joined));
          trips.push({
            id: trip.id,
            title: `${nights + 1} days in ${place[0].toUpperCase()}${place.slice(1)}`,
            start,
            days: Array.from({ length: Math.min(nights + 1, 3) }, (_, i) => ({
              title: `Day ${i + 1}`,
              items: [d.pick(MORNINGS), d.pick(EVENINGS)],
            })),
            notes: d.chance(0.5) ? [d.pick(NOTES)] : [],
          });
        }
      }

      const name = `${d.pick(FIRST)} ${d.pick(LAST)}`,
        last = visits[visits.length - 1],
        // Nobody can have done anything later than now.
        moment = (day: string) =>
          day === today
            ? new Date(now.getTime() - d.roll() * (now.getTime() - at(today, 0, 0).getTime()))
            : at(day, d.from(8, 22), d.from(0, 59)),
        joinedAt = moment(joined),
        seenAt = moment(last);
      list.push({
        person: {
          uid,
          name,
          email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}${list.length + 1}@example.com`,
          joined: joinedAt,
          seen: seenAt < joinedAt ? joinedAt : seenAt,
          paused: false,
          terms: "2026-12",
          likes: {
            city: d.pick(CITIES),
            moods: [...new Set([d.pick(MOODS), d.pick(MOODS)])],
            budget: d.pick([0, 8000, 12000, 15000, 20000, 35000]),
            language: d.pick(LANGUAGES),
          },
          counted,
        },
        activity: [...docs.values()].filter((doc) => counted || doc.id === "step_join"),
        kept: {
          trips,
          saved: saves ? [...new Set([d.pick(SAVED), d.pick(SAVED)])].map(([title, kind]) => ({ title, kind })) : [],
        },
      });
    }
  });
  return list;
}

/** Twenty weeks of a small product finding its feet. */
export const SAMPLE_WEEKS = [4, 6, 5, 9, 11, 10, 14, 13, 18, 21, 19, 26, 24, 31, 35, 33, 41, 46, 44, 58];
