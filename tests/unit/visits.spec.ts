import { expect, test } from "@playwright/test";
import { DEFAULTS } from "@/data/defaults";
import { CONTACT } from "@/data/legal";
import { generateTrip } from "@/lib/planner/generate";
import { ACCOUNTS } from "@/services/firebase/project";
import { visitToNote } from "@/store/visits";
import type { SavedItem, Trip } from "@/types";

const NOW = new Date("2026-12-30T20:00:00Z"); // Already the 31st in India.
const trip = (over: Partial<Trip>): Trip => ({
  ...generateTrip({ destinations: ["goa"], days: 3, travellers: 2, type: "friends" }),
  id: "t1",
  title: "A private title",
  notes: [{ id: "n", text: "A private note", at: "" }],
  status: "saved",
  ...over,
});
const someone = (trips: Trip[], analytics: boolean, noted?: Record<string, string>, saved: unknown[] = []) => ({
  account: { id: "a", name: "Asha", since: "2026-12-01T00:00:00.000Z", seen: {}, noted },
  user: { id: "a", name: "Asha", email: "asha@example.com", provenance: "live" as const },
  privacy: { ...DEFAULTS.privacy, analytics },
  trips,
  saved: saved as SavedItem[],
});

test("someone who hasn't said yes is noted as having come by, and nothing else", () => {
  const { visit, noted } = visitToNote(someone([trip({})], false, undefined, [{}]), NOW)!;
  expect(visit).toEqual({ day: "2026-12-31", joined: "2026-12-01", counting: false, steps: [], trips: [], gone: [] });
  expect(visitToNote(someone([trip({})], false, noted), NOW)).toBeNull();
});

test("a plan is noted by its outline, never by its words", () => {
  const { visit } = visitToNote(someone([trip({ startDate: "2027-01-05" })], true, undefined, [{}]), NOW)!;
  expect(visit.steps).toEqual(["save", "plan"]);
  expect(visit.trips).toEqual([
    { id: "t1", places: ["goa"], start: "2027-01-05", nights: 2, people: 2, with: "friends", happened: false },
  ]);
  expect(JSON.stringify(visit)).not.toContain("private");
});

test("a draft isn't a plan, and dates passing doesn't mean they went", () => {
  const { visit } = visitToNote(
    someone([trip({ status: "draft" }), trip({ id: "t2", status: "upcoming", startDate: "2026-12-05" })], true),
    NOW,
  )!;
  expect(visit.trips.map((t) => [t.id, t.happened])).toEqual([["t2", false]]);
  expect(visit.steps).toEqual(["plan"]);
});

test("only what is new is noted, and a deleted plan is taken back", () => {
  const { noted } = visitToNote(someone([trip({ startDate: "2026-12-20" })], true), NOW)!;
  expect(visitToNote(someone([trip({ startDate: "2026-12-20" })], true, noted), NOW)).toBeNull();
  const went = visitToNote(someone([trip({ startDate: "2026-12-20", status: "completed" })], true, noted), NOW)!.visit;
  expect(went.steps).toEqual(["went"]);
  expect(went.trips[0].happened).toBe(true);
  expect(visitToNote(someone([], true, noted), NOW)!.visit.gone).toEqual(["t1"]);
});

test("accounts can't go live before the privacy policy says where to write", () => {
  if (ACCOUNTS === "live") expect(CONTACT).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
});
