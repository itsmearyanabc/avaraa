/** What there is to note about someone's visit, worked out from what is in this browser. */
import { dayOf, type TripOutline, type Visit } from "@/lib/visits";
import type { Trip } from "@/types";
import type { AvaraState } from ".";

/** Where, when and how many. Never the title, the notes or what is planned for each day. */
const outline = (t: Trip): TripOutline => ({
  id: t.id,
  places: [...new Set(t.destinations)].slice(0, 12),
  start: t.startDate ?? null,
  nights: t.days.length - 1,
  people: Math.round(t.travellers),
  with: t.type,
  // Dates passing isn't enough. They have to have said that they went.
  happened: t.status === "completed" && !!t.startDate,
});

/** The visit to report, and how this browser remembers having reported it. Null when there is nothing new. */
export function visitToNote(
  s: Pick<AvaraState, "account" | "user" | "privacy" | "trips" | "saved">,
  now = new Date(),
): { visit: Visit; noted: Record<string, string> } | null {
  if (!s.account || !s.user) return null;
  const day = dayOf(now),
    counting = s.privacy.analytics,
    // An idea that was never kept isn't a plan, and neither is a trip taken before Avara, which has nothing planned in it.
    trips = counting
      ? s.trips
          .filter((t) => t.status !== "draft" && t.days.some((d) => d.items.length) && /^[\w-]{1,200}$/.test(t.id))
          .map(outline)
      : [],
    steps: Visit["steps"] = counting
      ? [
          ...(s.saved.length ? (["save"] as const) : []),
          ...(trips.length ? (["plan"] as const) : []),
          ...(trips.some((t) => t.happened) ? (["went"] as const) : []),
        ]
      : [],
    before = s.account.noted ?? {},
    noted: Record<string, string> = {
      visit: `${day} ${s.user.name} ${counting}`,
      ...Object.fromEntries(steps.map((step) => [`step_${step}`, "1"])),
      ...Object.fromEntries(trips.map((t) => [`trip_${t.id}`, JSON.stringify(t)])),
    },
    fresh = (key: string) => noted[key] !== before[key],
    gone = counting
      ? Object.keys(before).flatMap((k) => (k.startsWith("trip_") && !(k in noted) ? [k.slice(5)] : []))
      : [];
  if (!gone.length && !Object.keys(noted).some(fresh)) return null;
  return {
    visit: {
      day,
      joined: dayOf(new Date(s.account.since)),
      counting,
      steps: steps.filter((step) => fresh(`step_${step}`)),
      trips: trips.filter((t) => fresh(`trip_${t.id}`)),
      gone,
    },
    noted,
  };
}
