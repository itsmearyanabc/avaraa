import type { Page } from "@playwright/test";
import { addDays, isoDay } from "@/lib/format";
import { generateTrip } from "@/lib/planner/generate";
import { tripHref } from "@/lib/site";
import type { BookingDraft, QuoteRequest, SavedItem, Trip } from "@/types";

const day = (n: number) => isoDay(addDays(new Date(), n));

/** A browser that has been used for a while: trips at every stage, saved places, a booking in progress and a quotation request. */
export function usedState() {
  const at = new Date().toISOString();
  const trip = (id: string, over: Partial<Trip>, g: Parameters<typeof generateTrip>[0]): Trip => ({
    ...generateTrip(g),
    id,
    ...over,
  });
  const save = (
    kind: SavedItem["kind"],
    ref: string,
    title: string,
    sub: string,
    photo: string,
    href: string,
    collection?: string,
  ): SavedItem => ({ key: `${kind}:${ref}`, kind, ref, title, sub, photo, href, collection, at });
  const trips = [
    trip(
      "trip-goa",
      { status: "upcoming", notes: [{ id: "n1", text: "Ask about late check-out", at }] },
      {
        destinations: ["goa"],
        days: 3,
        from: "delhi",
        travellers: 2,
        budget: 30000,
        tier: "budget",
        startDate: day(12),
      },
    ),
    trip(
      "trip-hills",
      { status: "draft" },
      { destinations: ["manali", "kasol"], days: 6, from: "delhi", travellers: 4, budget: 60000 },
    ),
    trip(
      "trip-old",
      { status: "completed" },
      { destinations: ["rishikesh"], days: 3, from: "delhi", travellers: 1, startDate: day(-40) },
    ),
    trip(
      "trip-shared",
      { status: "saved", shared: true },
      { destinations: ["udaipur"], days: 3, from: "mumbai", travellers: 2 },
    ),
  ];
  const saved = [
    save("destination", "goa", "Goa", "Goa", "goa", "/destinations/goa", "With friends"),
    save("destination", "ladakh", "Ladakh", "Ladakh", "ladakh", "/destinations/ladakh", "Someday"),
    save("stay", "coco-and-tide", "Coco & Tide", "Beach huts, Goa", "stay-hut", "/stays/coco-and-tide"),
    save("event", "salt-and-synth", "Salt & Synth", "Goa", "event-night", "/events/salt-and-synth"),
  ];
  const booking = (id: string, over: Partial<BookingDraft>): BookingDraft =>
    ({
      id,
      kind: "stay",
      ref: "coco-and-tide",
      title: "Coco & Tide",
      photo: "stay-hut",
      date: day(12),
      until: day(14),
      qty: 2,
      amount: 6400,
      sub: "Beach hut, 2 guests",
      lines: [{ label: "2 nights", amount: 6400 }],
      status: "draft",
      createdAt: at,
      ...over,
    }) as BookingDraft;
  const quotes: QuoteRequest[] = [
    {
      id: "quote-1",
      agencySlugs: ["northbound-co", "tide-and-trail"],
      destination: "goa",
      startDate: day(20),
      days: 4,
      travellers: 2,
      budget: 40000,
      notes: "",
      contact: { name: "Asha Test", email: "asha@example.com" },
      consent: { shareContact: true, followUps: false, at },
      createdAt: at,
      status: "draft-local",
    },
  ];
  return {
    user: null,
    trips,
    activeTripId: "trip-goa",
    saved,
    collections: ["Someday", "With friends"],
    outings: [],
    chat: [],
    history: [],
    quotes,
    bookings: [booking("bk-draft", {}), booking("bk-held", { status: "held-demo" })],
    prefs: {
      homeCity: "delhi",
      moods: ["beach"],
      tier: "mid",
      tripBudget: 20000,
      food: [],
      dna: { pace: 40, crowd: 35, comfort: 50, planning: 45 },
      language: "English",
    },
    privacy: { personalise: true, shareTripsByLink: true, agencyContact: false, analytics: false, location: false },
    notifications: { tripReminders: true, weekendIdeas: false, priceNotes: false, safety: true },
  };
}

/** Start the page with that state already in local storage. */
export const useUsedBrowser = (page: Page) =>
  page.addInitScript((state) => {
    if (!localStorage.getItem("avara-demo")) localStorage.setItem("avara-demo", JSON.stringify({ state, version: 1 }));
  }, usedState());

/** Pages that only have something to show once the app has been used. */
export const USED_ROUTES = [
  "/my-trips",
  "/my-trips?tab=drafts",
  "/my-trips?tab=completed",
  "/travels",
  "/saved",
  "/saved?in=Someday",
  tripHref("trip-goa"),
  tripHref("trip-hills"),
  "/plan",
  "/bookings",
  "/bookings?tab=requests",
  "/checkout?booking=bk-draft",
  "/checkout?booking=bk-held",
  "/profile",
  "/settings",
];
