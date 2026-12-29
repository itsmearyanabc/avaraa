import { cities } from "@/data/cities";
import { destinations } from "@/data/destinations";
import type { Mood, PlanRequest, TripType } from "@/types";
import { romanise } from "./voice";

/* A small rule-based reader for English, Hindi and Hinglish. It stands in for the model. */
const MOOD_WORDS: [Mood, RegExp][] = [
  ["beach", /beach|sea\b|samundar|samudra|coast|island|surf|sand/],
  ["mountains", /mountain|hill|pahad|snow|himala|trek|barf/],
  ["date", /\bdate\b|romantic|anniversary|girlfriend|boyfriend|\bgf\b|\bbf\b|partner|honeymoon/],
  ["wild", /wild|jungle|forest|adventure|raft|camp|cave|waterfall|offbeat/],
  ["party", /party|club|nightlife|\bdj\b|dance/],
  ["road", /road ?trip|drive|bike trip|roadtrip/],
  ["food", /food|khana|eat|foodie|cuisine/],
  ["peace", /peace|quiet|break|shaant|shanti|sukoon|relax|calm|slow|burn(ed|t)? ?out|tired|thak|aaram|detox/],
];
const TYPES: [TripType, RegExp, number][] = [
  ["couple", /couple|girlfriend|boyfriend|\bgf\b|\bbf\b|partner|wife|husband|honeymoon|anniversary|romantic/, 2],
  ["family", /family|parents|kids|mummy|papa|parivaar|maa\b/, 4],
  ["friends", /friends?|dost|yaar|gang|squad|buddies|roommates/, 4],
  ["solo", /solo|akela|akele|alone|by myself|just me/, 1],
];
const NUM: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
};
const num = (s: string) => NUM[s] ?? Number(s);

export function parseBudget(t: string): number | undefined {
  const m =
    t.match(/(?:₹|rs\.?|inr)\s*([\d,.]+)\s*(k|lakhs?|lacs?)?/) ??
    t.match(/([\d,.]+)\s*(k|lakhs?|lacs?)\b/) ??
    t.match(/(?:under|below|budget(?: of| to| is)?|within|max|upto|up to|around|andar|mein)\s*([\d,]{4,})()/) ??
    t.match(/\b(\d{1,2},\d{3}|\d{4,6})()\b/);
  if (!m) return;
  const v = parseFloat(m[1].replace(/,/g, "")) * (m[2] ? (m[2] === "k" ? 1e3 : 1e5) : 1);
  return v >= 300 ? Math.round(v) : undefined;
}
export function parseDays(t: string): number | undefined {
  const m = t.match(
    /\b(\d{1,2}|one|two|three|four|five|six|seven|ek|do|teen|chaa?r|pan?a?nch)[\s-]*(day|days|din|night|nights|raat)\b/,
  );
  if (m) {
    const n = num(m[1]) + (/night|raat/.test(m[2]) ? 1 : 0);
    return Math.min(12, Math.max(1, n));
  }
  if (/long weekend/.test(t)) return 3;
  if (/weekend|sat(urday)? (and|to) sun/.test(t)) return 3;
  if (/\bweek\b|hafta|hafte/.test(t)) return 7;
}
export const parseDestinations = (t: string) =>
  destinations
    .map((d) => ({
      s: d.slug,
      i: Math.min(
        ...d.aliases.map((a) => {
          const k = t.search(new RegExp(`\\b${a}\\b`));
          return k < 0 ? 1e9 : k;
        }),
      ),
    }))
    .filter((x) => x.i < 1e9)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);

export interface Parsed extends PlanRequest {
  destinations: string[];
  intent: "trip" | "date" | "nearby" | "greeting";
}
export function parsePrompt(raw: string): Parsed {
  const t = romanise(raw).toLowerCase().replace(/[’']/g, "");
  const from =
    cities.find((c) => new RegExp(`(from|starting) (${c.id}|${c.name.toLowerCase()})|\\b${c.id} (se|to)\\b`).test(t))
      ?.id ??
    (/(from|starting) bangalore|bangalore se/.test(t)
      ? "bengaluru"
      : /(from|starting) (bombay)|bombay se/.test(t)
        ? "mumbai"
        : undefined);
  const moods = MOOD_WORDS.filter(([, r]) => r.test(t)).map(([m]) => m),
    ty = TYPES.find(([, r]) => r.test(t));
  const people = t.match(
    /\b(\d{1,2}|two|three|four|five|six|do|teen|chaa?r)\s*(people|persons|log|of us|friends|travell?ers|adults|dost)\b/,
  );
  // "for 2" or "for two", as long as it is not "for 2 days" or "for 2,000".
  const party = t.match(
    /\bfor (\d{1,2}|two|three|four|five|six)\b(?![\d,.]*\d)(?!\s*-?\s*(?:days?|din|nights?|raat|k\b|hours?|hrs?|weeks?|months?|lakhs?|lacs?|rs|rupees|thousand))/,
  );
  const ds = parseDestinations(t),
    days = parseDays(t);
  const intent =
    !ds.length && !days && /\bdate\b/.test(t) && !/trip/.test(t)
      ? "date"
      : !ds.length && /near me|nearby|near by|aas ?paas|few hours|tonight|aaj/.test(t)
        ? "nearby"
        : /^(hi|hey|hello|namaste|hola|yo|sup)[\s!.]*$/.test(t.trim())
          ? "greeting"
          : "trip";
  return {
    prompt: raw,
    from,
    destinations: ds,
    destination: ds[0],
    days,
    budget: parseBudget(t),
    moods,
    type: /surprise/.test(t) ? "surprise" : ty?.[0],
    travellers: people
      ? num(people[1]) + (/friends|dost/.test(people[2]) && /\b(me|i|my|with|mere)\b/.test(t) ? 1 : 0)
      : party
        ? num(party[1])
        : ty?.[2],
    intent,
  };
}
