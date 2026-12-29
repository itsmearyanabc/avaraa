import type { Metadata } from "next";
import { EventsView } from "@/components/events/events-view";
import { Night } from "@/components/events/night";
import { UrlState } from "@/hooks/use-url-state";
import { indiaToday } from "@/lib/event-date";
import { isoDay } from "@/lib/format";
import { api } from "@/services";

export const metadata: Metadata = {
  title: "Events",
  description: "Concerts, comedy, workshops and late nights. Filter by city, date and what you're in the mood for.",
};
/** The soonest event leads the page, so the static copy is redrawn every hour. */
export const revalidate = 3600;

export default async function EventsPage() {
  const initial = await api.events.list();
  return (
    <Night>
      <div className="wrap">
        <h1 className="h-xl max-w-[11ch] text-lime">Tonight looks interesting.</h1>
        <p className="mt-3 max-w-md text-lg">Good days rarely happen indoors. Good nights sometimes do.</p>
      </div>
      <UrlState>
        <EventsView initial={initial} drawnOn={isoDay(indiaToday())} />
      </UrlState>
    </Night>
  );
}
