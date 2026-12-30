import type { Settings } from "@/types";
import { DEFAULT_CITY } from "./cities";

/** What everyone starts with. */
export const DEFAULTS: Settings = {
  prefs: {
    homeCity: DEFAULT_CITY,
    moods: [],
    tier: "mid",
    tripBudget: 0,
    food: [],
    dna: { pace: 40, crowd: 35, comfort: 50, planning: 45 },
    language: "English",
  },
  privacy: {
    personalise: true,
    shareTripsByLink: false,
    agencyContact: false,
    analytics: false,
    location: false,
  },
  notifications: { tripReminders: true, weekendIdeas: false, priceNotes: false, safety: true },
};
export const FIRST_COLLECTIONS = ["Someday", "With friends"];
