/**
 * What an account's documents look like, and the check every one passes on its way in. A document that fails is left exactly
 * as it is: it may come from a newer version of the app, and guessing at it could spoil someone's trip.
 *
 * Fields this version doesn't know are kept and written back, so an older tab can't strip what a newer one added.
 */
import { z } from "zod";
import { destinationBySlug } from "@/data/destinations";
import type { Settings, Shelf, Trip } from "@/types";
import { Unreadable } from "./fault";

/** Raise this when a change would confuse an older version of the app. firestore.rules checks it too. */
export const VERSION = 1;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  place = z.string().refine((s) => !!destinationBySlug(s), "Unknown place"),
  tier = z.enum(["budget", "mid", "comfort"]),
  mood = z.enum(["beach", "mountains", "date", "wild", "party", "road", "food", "peace"]);

const item = z.looseObject({
  id: z.string(),
  activityId: z.string().optional(),
  title: z.string(),
  kind: z.enum(["water", "nature", "culture", "food", "adventure", "chill", "nightlife", "transit", "stay"]),
  slot: z.enum(["morning", "afternoon", "evening", "night"]),
  hours: z.number(),
  cost: z.number(),
  note: z.string(),
  coords: z.tuple([z.number(), z.number()]).optional(),
});
const trip = z.looseObject({
  v: z.literal(VERSION),
  id: z.string(),
  title: z.string(),
  from: z.string(),
  destinations: z.array(place).min(1),
  startDate: day.optional(),
  travellers: z.number(),
  type: z.enum(["solo", "couple", "friends", "family", "group", "agency", "surprise"]),
  budget: z.number().optional(),
  tier,
  days: z.array(z.looseObject({ id: z.string(), destination: place, title: z.string(), items: z.array(item) })).min(1),
  notes: z.array(z.looseObject({ id: z.string(), text: z.string(), at: z.string() })),
  packed: z.array(z.string()),
  status: z.enum(["draft", "saved", "upcoming", "completed"]),
  shared: z.boolean(),
  fromLink: z.boolean().optional(),
  provenance: z.enum(["demo", "live"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const shelf = z.looseObject({
  v: z.literal(VERSION),
  items: z.array(
    z.looseObject({
      key: z.string(),
      kind: z.enum(["destination", "stay", "food", "experience", "event", "inspiration"]),
      ref: z.string(),
      title: z.string(),
      sub: z.string(),
      photo: z.string().optional(),
      // Only ever a page of this site.
      href: z.string().regex(/^\/(?![/\\])/),
      collection: z.string().optional(),
      at: z.string(),
    }),
  ),
  collections: z.array(z.string()),
  outings: z.array(
    z.looseObject({
      id: z.string(),
      kind: z.enum(["date", "nearby"]),
      title: z.string(),
      city: z.string(),
      date: day.optional(),
      steps: z.array(
        z.looseObject({
          time: z.string().optional(),
          title: z.string(),
          note: z.string(),
          cost: z.number(),
          area: z.string().optional(),
        }),
      ),
      total: z.number(),
      people: z.number(),
      createdAt: z.string(),
    }),
  ),
});

const settings = z.looseObject({
  v: z.literal(VERSION),
  prefs: z.looseObject({
    homeCity: z.string(),
    moods: z.array(mood),
    tier,
    tripBudget: z.number(),
    food: z.array(z.string()),
    dna: z.looseObject({ pace: z.number(), crowd: z.number(), comfort: z.number(), planning: z.number() }),
    language: z.enum(["English", "Hindi", "Hinglish"]),
  }),
  privacy: z.looseObject({
    personalise: z.boolean(),
    shareTripsByLink: z.boolean(),
    agencyContact: z.boolean(),
    analytics: z.boolean(),
    location: z.boolean(),
  }),
  notifications: z.looseObject({
    tripReminders: z.boolean(),
    weekendIdeas: z.boolean(),
    priceNotes: z.boolean(),
    safety: z.boolean(),
  }),
});

function reader<T>(shape: z.ZodType) {
  return (raw: unknown): T => {
    const r = shape.safeParse(raw);
    if (!r.success) throw new Unreadable();
    const { v: _v, ...data } = r.data as { v: number };
    void _v;
    return data as T;
  };
}
export const readTrip = reader<Trip>(trip);
export const readShelf = reader<Shelf>(shelf);
export const readSettings = reader<Settings>(settings);

/** Ready to store: the version added, and anything undefined left out, which a database has no word for. */
export const pack = (x: Trip | Shelf | Settings): Record<string, unknown> => ({
  v: VERSION,
  ...(JSON.parse(JSON.stringify(x)) as object),
});
