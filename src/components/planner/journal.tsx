"use client";
import Link from "next/link";
import { useState } from "react";
import { Bookmark, Check, ChevronDown, PencilLine, Plus, Repeat2 } from "lucide-react";
import { QuoteDialog } from "@/components/agencies/quote-form";
import { Print } from "@/components/brand/print";
import { PassportStamp } from "@/components/brand/stamp";
import { Button } from "@/components/ui/button";
import { DemoTag } from "@/components/ui/feedback";
import { agencies } from "@/data/agencies";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { useMedia } from "@/hooks";
import { useMe } from "@/hooks/use-account";
import { useTripEditor } from "@/hooks/use-trip-editor";
import { tierLabel } from "@/lib/budget";
import { addDays, cx, dayRange, isSample, listOf, parseDay, plural } from "@/lib/format";
import { editTrip } from "@/lib/planner/edit";
import { tripHref } from "@/lib/site";
import { useAvara } from "@/store";
import type { ItineraryDay, Trip } from "@/types";
import { BudgetCard, BudgetLine } from "./budget-card";
import { Days } from "./day-timeline";
import { AddThing, SwapPlace, TripSettings } from "./trip-dialogs";
import { TripMap } from "./trip-map";

export const tripDates = (t: Trip) =>
  t.startDate
    ? dayRange(parseDay(t.startDate), addDays(parseDay(t.startDate), t.days.length - 1))
    : plural(t.days.length, "day");
export const isSaved = (t: Trip) => t.status !== "draft";

/** Keep a draft. Trips with a date go under Upcoming. */
export function SaveTrip({ trip, className, small }: { trip: Trip; className?: string; small?: boolean }) {
  const edit = useTripEditor(trip.id),
    live = useMe()?.provenance === "live",
    toast = useAvara((s) => s.toast);
  if (isSaved(trip))
    return (
      <Link href={tripHref(trip.id)} className={cx("btn btn-paper", small && "btn-sm", className)}>
        <Check size={19} strokeWidth={2.8} aria-hidden /> Open trip page
      </Link>
    );
  return (
    <Button
      small={small}
      className={className}
      onClick={() => {
        edit((t) => ({ ...t, status: t.startDate ? "upcoming" : "saved", updatedAt: new Date().toISOString() }));
        toast(live ? "Saved to My Trips" : "Saved to My Trips on this device");
      }}
    >
      <Bookmark size={19} strokeWidth={2.4} aria-hidden /> Save trip
    </Button>
  );
}

/** On wide screens these sit beside the plan. On small ones they fold away above it. */
function Drawer({
  title,
  wide,
  open,
  children,
}: {
  title: string;
  wide: boolean;
  open?: boolean;
  children: React.ReactNode;
}) {
  if (wide)
    return (
      <section className="sheet relative p-5">
        <h3 className="h-md mb-3 text-teal">{title}</h3>
        {children}
      </section>
    );
  return (
    <details open={open} className="sheet group/d">
      <summary className="flex min-h-14 list-none items-center justify-between px-4 font-bold text-teal [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={21} strokeWidth={2.4} aria-hidden className="transition-transform group-open/d:rotate-180" />
      </summary>
      <div className="px-4 pb-5">{children}</div>
    </details>
  );
}

export function Journal({ trip }: { trip: Trip }) {
  const edit = useTripEditor(trip.id),
    wide = useMedia("(min-width: 80rem)");
  const [settings, setSettings] = useState(false),
    [swap, setSwap] = useState<string | null>(null),
    [adding, setAdding] = useState<ItineraryDay | null>(null),
    [quote, setQuote] = useState(false);
  const stops = trip.destinations.map((s) => destinationBySlug(s)!),
    first = stops[0],
    helpers = agencies.filter((a) => trip.destinations.some((s) => a.serves.includes(s)));

  const route = (
    <Drawer title="The route" wide={wide}>
      <TripMap trip={trip} />
    </Drawer>
  );
  const budget = (
    <Drawer title="What it comes to" wide={wide}>
      <BudgetCard trip={trip} edit={edit} />
    </Drawer>
  );
  const arranged = (
    <Drawer title="Rather have it arranged?" wide={wide}>
      {helpers.length ? (
        <p>
          {listOf(helpers.map((a) => a.name))} {helpers.length === 1 ? "knows" : "know"} this route. Ask for a quotation
          and compare it with doing it yourself.
        </p>
      ) : (
        <p>No agency on Avara covers {listOf(stops.map((s) => s.name))} yet.</p>
      )}
      {helpers.length > 0 && (
        <Button look="teal" small className="mt-4 w-full" onClick={() => setQuote(true)}>
          Ask for quotations
        </Button>
      )}
    </Drawer>
  );

  return (
    <div className="mx-auto w-full max-w-[72rem] px-4 pt-7 pb-28 sm:px-7 lg:pt-14 lg:pb-20 xl:px-10">
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <article className="sheet grain relative px-4 pt-6 pb-8 sm:pr-9 sm:pl-16 sm:pt-9" aria-label={trip.title}>
          {/* Punched holes along the spine */}
          <div
            aria-hidden
            className="absolute inset-y-3 left-4 hidden w-5 sm:block"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, #f6ebc4 0 6.5px, #cbbd8d 7px 8px, #0000 8.6px) 0 0 / 20px 52px",
            }}
          />

          <header className="relative">
            <div className="flex items-start gap-6">
              <div className="min-w-0 flex-1">
                <h2 className="h-lg text-teal">{trip.title}</h2>
                <p className="hand mt-1.5 text-xl/snug text-ink-soft">{first.line}</p>
                <p className="mt-3 text-[1.0625rem]">
                  {tripDates(trip)} from {cityById(trip.from).name}, for{" "}
                  {trip.travellers === 1 ? "one" : trip.travellers}.{" "}
                  <span className="text-ink-soft">{tierLabel[trip.tier]}.</span>
                </p>
              </div>
              <div className="relative hidden w-44 shrink-0 md:block">
                <Print id={first.photos[0]} alt="" ratio="1/1" tilt={3} tape="lime" sizes="176px" />
                <PassportStamp
                  top={first.name.length > 11 ? first.name.split(" ")[0].toUpperCase() : first.name.toUpperCase()}
                  bottom="BOUND"
                  sub="AVARA"
                  colour="#b93a14"
                  tilt={-14}
                  className="absolute -bottom-7 -left-10 w-24"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="slip" onClick={() => setSettings(true)}>
                <PencilLine size={17} strokeWidth={2.3} aria-hidden /> Dates and people
              </button>
              {stops.map((s) => (
                <button key={s.slug} type="button" className="slip" onClick={() => setSwap(s.slug)}>
                  <Repeat2 size={17} strokeWidth={2.3} aria-hidden /> Swap {s.name}
                </button>
              ))}
            </div>
            {/* Small screens keep this in the bar at the bottom */}
            <div className="mt-5 hidden flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t-2 border-dashed border-line pt-5 lg:flex">
              <BudgetLine trip={trip} className="min-w-56 flex-1" />
              <SaveTrip trip={trip} />
            </div>
          </header>

          {!wide && (
            <div className="mt-6 grid gap-3 xl:hidden">
              {budget}
              {route}
              {arranged}
            </div>
          )}

          <Days trip={trip} edit={edit} onAdd={setAdding} className="mt-10 space-y-12" />
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-line pt-5">
            <Button look="paper" onClick={() => edit((t) => editTrip.addDay(t), "Added a day")}>
              <Plus size={19} strokeWidth={2.6} aria-hidden /> Add a day
            </Button>
            {isSample(trip) && <DemoTag>Demo plan. Check timings and prices before you book.</DemoTag>}
          </div>
        </article>
        {wide && (
          <aside aria-label="Map, agencies and budget" className="hidden space-y-6 self-stretch xl:block">
            {route}
            {arranged}
            <div className="sticky top-28">{budget}</div>
          </aside>
        )}
      </div>

      <TripSettings trip={trip} edit={edit} open={settings} onClose={() => setSettings(false)} />
      <SwapPlace trip={trip} slug={swap} edit={edit} onClose={() => setSwap(null)} />
      <AddThing trip={trip} day={adding} edit={edit} onClose={() => setAdding(null)} />
      <QuoteDialog open={quote} onClose={() => setQuote(false)} seed={{ trip }} />
    </div>
  );
}
