import { dayLabel, dayRange, parseDay } from "@/lib/format";
import type { BookingDraft } from "@/types";

export const bookingDates = (b: BookingDraft) =>
  !b.date ? "No date yet" : b.until ? dayRange(parseDay(b.date), parseDay(b.until)) : dayLabel(parseDay(b.date));
export const listingHref = (b: BookingDraft) => (b.kind === "stay" ? `/stays/${b.ref}` : `/events/${b.ref}`);
/** What each state means, in words a traveller would use. Never calls a demo booking a booking. */
export const STATUS: Record<BookingDraft["status"], { label: string; tone: string }> = {
  draft: { label: "Not finished", tone: "text-sunset-deep" },
  "held-demo": { label: "Practice run, not a real booking", tone: "text-ocean-deep" },
  confirmed: { label: "Confirmed", tone: "text-ocean-deep" },
  cancelled: { label: "Cancelled", tone: "text-ink-soft" },
};
