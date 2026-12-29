"use client";
import { Tape } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { StayCard } from "@/components/discovery/stay-card";
import { tripDates } from "@/components/planner/journal";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { useStays } from "@/hooks/use-api";
import { tierLabel } from "@/lib/budget";
import { countdown } from "@/lib/trip-stage";
import { plural } from "@/lib/format";
import type { Trip } from "@/types";

/** Cover photograph with the trip name on a paper label, like the first page of an album. */
export function TripCover({ trip }: { trip: Trip }) {
  const d = destinationBySlug(trip.destinations[0])!,
    soon = trip.status !== "draft" && countdown(trip);
  return (
    // No stacking context here: the label has to sit above the torn edge of the sheet that follows.
    <header className="relative bg-teal-deep">
      <div className="absolute inset-0 overflow-hidden">
        <Photo id={d.photos[0]} sizes="100vw" preload />
      </div>
      <div className="wrap flex min-h-[25rem] items-end pt-32 lg:min-h-[33rem] print:min-h-56 print:pt-20">
        <div className="sheet grain relative z-20 -mb-10 w-full max-w-2xl -rotate-[0.7deg] px-6 pt-7 pb-6 sm:px-9 sm:pt-9 sm:pb-8">
          <Tape colour="lime" className="-top-4 left-8 -rotate-6" />
          <Tape colour="sunset" className="-top-3 right-8 rotate-3" />
          <h1 className="h-xl text-teal">{trip.title}</h1>
          <p className="hand mt-1.5 text-xl/snug text-ink-soft sm:text-2xl/snug">{d.line}</p>
          <p className="mt-3 text-lg">
            {tripDates(trip)} from {cityById(trip.from).name}, for {trip.travellers === 1 ? "one" : trip.travellers}.
            {soon && <strong className="text-sunset-deep"> {soon}</strong>}
          </p>
        </div>
      </div>
    </header>
  );
}

/** One row per stop: somewhere to sleep, and how to reach it. Prefers the comfort level the trip was planned with. */
export function TripStops({ trip }: { trip: Trip }) {
  const { data = [] } = useStays({});
  return (
    <ul className="space-y-14">
      {trip.destinations.map((slug, k) => {
        const d = destinationBySlug(slug)!,
          here = trip.days.filter((x) => x.destination === slug).length,
          nights = k === trip.destinations.length - 1 ? here - 1 : here;
        const options = data.filter((s) => s.destination === slug),
          pick = options.find((s) => s.tier === trip.tier) ?? options[0];
        return (
          <li key={slug} className="grid items-start gap-x-14 gap-y-8 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-lg">
                <strong>{d.name}</strong>, {nights > 0 ? plural(nights, "night") : "day trip"}
              </h3>
              {pick ? (
                <StayCard stay={pick} heading="h3" sizes="(min-width:768px) 560px, 92vw" />
              ) : (
                <p className="border-2 border-dashed border-[#c9b988] px-5 py-8 text-ink-soft">
                  No stays listed in {d.name} yet. We&rsquo;ve budgeted for {tierLabel[trip.tier].toLowerCase()}.
                </p>
              )}
            </div>
            <div>
              <h3 className="mb-1 text-lg font-bold">Getting to {d.name}</h3>
              <ul className="divide-y divide-dashed divide-[#c9b988]">
                {d.transport.map((t) => (
                  <li key={t.mode} className="py-3.5">
                    <strong className="block">{t.mode[0].toUpperCase() + t.mode.slice(1)}</strong>
                    {t.detail}
                  </li>
                ))}
              </ul>
              {d.safety[0] && (
                <p className="mt-4 border-l-4 border-sunset pl-4">
                  <strong className="block">Worth knowing</strong>
                  {d.safety[0]}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
