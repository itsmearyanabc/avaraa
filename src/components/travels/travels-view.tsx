"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus, Share2 } from "lucide-react";
import { SyncNote, Unreachable } from "@/components/account/sync-note";
import { Art } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { Sheet } from "@/components/layout/page-head";
import { tripDates } from "@/components/planner/journal";
import { TripMenu } from "@/components/trips/trip-cards";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeletons } from "@/components/ui/feedback";
import { destinationBySlug } from "@/data/destinations";
import { useArrival } from "@/hooks/use-account";
import { cx, plural } from "@/lib/format";
import type { Subject } from "@/lib/share-card";
import { tripHref } from "@/lib/site";
import { badges, finished, tier, totals, type Earned } from "@/lib/travels";
import { useAvara } from "@/store";
import type { Trip } from "@/types";
import { BadgePatch } from "./badge-patch";
import { PastTrip } from "./past-trip";
import { ShareCard } from "./share-card";
import { badgeSubject, totalsSubject, tripSubject } from "./subjects";

const TILT = [-2.2, 1.6, -1.2, 2.4];
type Share = (s: Subject) => void;

/** The answer first: how much they've been out, and what comes next. */
function Summary({ done, onShare, onAdd }: { done: Trip[]; onShare: Share; onAdd: () => void }) {
  const n = totals(done),
    t = tier(n.trips);
  const facts: [number, string][] = [
    [n.trips, n.trips === 1 ? "trip" : "trips"],
    [n.days, n.days === 1 ? "day away" : "days away"],
    [n.places, n.places === 1 ? "place" : "places"],
    [n.states, n.states === 1 ? "state" : "states"],
  ];
  return (
    <section
      aria-labelledby="tier"
      className="on-dark grain relative overflow-hidden bg-teal px-5 pt-7 pb-8 text-ivory sm:px-9 sm:pt-9 lg:px-12 lg:py-11"
      style={{ borderRadius: "10px 15px 11px 17px" }}
    >
      <Art
        name="suitcase"
        sizes="240px"
        className="absolute right-8 bottom-6 hidden h-[72%] w-auto rotate-3 md:block lg:right-14"
      />
      <div className="relative md:max-w-[66%]">
        <h2 id="tier" className="h-xl text-lime">
          {t.name}
        </h2>
        <p className="mt-2 text-lg">{t.line}</p>
        <dl className="mt-7 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {facts.map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse">
              <dt>{l}</dt>
              <dd className="display num text-5xl lg:text-6xl">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 max-w-xl">
          <ol aria-hidden className="flex gap-1.5">
            {Array.from({ length: t.of }, (_, i) => (
              <li
                key={i}
                className={cx("h-2.5 flex-1 rounded-[3px_5px_4px_6px]", i < t.level ? "bg-lime" : "bg-ivory/25")}
              />
            ))}
          </ol>
          <p className="mt-2.5">
            {t.next ? `${plural(t.left, "more trip")} to ${t.next.name}.` : "That's the top. Keep going anyway."}
          </p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          {done.length > 0 ? (
            <>
              <Button onClick={() => onShare(totalsSubject(done))}>
                <Share2 size={18} strokeWidth={2.4} aria-hidden /> Share this
              </Button>
              <Button look="paper" onClick={onAdd}>
                <Plus size={19} strokeWidth={2.6} aria-hidden /> Add a past trip
              </Button>
            </>
          ) : (
            <>
              <Button onClick={onAdd}>
                <Plus size={19} strokeWidth={2.6} aria-hidden /> Add a past trip
              </Button>
              <ButtonLink look="paper" href="/plan">
                Plan the first one
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Row({ trip, i, onShare }: { trip: Trip; i: number; onShare: Share }) {
  const d = destinationBySlug(trip.destinations[0])!;
  return (
    <li className="group relative flex items-start gap-4 py-5 sm:gap-7">
      <div
        className="photo w-24 shrink-0 pb-[0.5rem] transition-[rotate] duration-300 ease-paper group-hover:rotate-0! sm:w-36"
        style={{ rotate: `${TILT[i % 4]}deg` }}
      >
        <div className="photo-img aspect-square sm:aspect-[4/3]">
          <Photo id={d.photos[0]} alt="" sizes="144px" />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="h-md text-teal">
          <Link href={tripHref(trip.id)} className="after:absolute after:inset-0 after:content-['']">
            {trip.title}
          </Link>
        </h4>
        <p className="mt-0.5 text-ink-soft">
          {tripDates(trip)}, {trip.travellers === 1 ? "on your own" : `${trip.travellers}\u00a0of\u00a0you`}
        </p>
        <button
          type="button"
          className="slip relative z-10 mt-3"
          aria-label={`Make a card for ${trip.title}`}
          onClick={() => onShare(tripSubject(trip))}
        >
          <Share2 size={16} strokeWidth={2.4} aria-hidden /> Make a card
        </button>
      </div>
      <TripMenu trip={trip} />
    </li>
  );
}

function BadgeItem({ badge: b, i, onShare }: { badge: Earned; i: number; onShare: Share }) {
  return (
    <li className="relative text-center">
      <div
        className={cx(b.by && "transition-transform duration-300 ease-paper hover:scale-[1.03]")}
        style={{ rotate: b.by ? `${TILT[i % 4]}deg` : undefined }}
      >
        <BadgePatch badge={b} className="mx-auto w-[8.5rem] sm:w-40" />
      </div>
      <h3 className="h-sm mt-3 text-teal">{b.name}</h3>
      {b.by ? (
        <>
          <p className="mt-0.5 text-[0.9375rem]">{b.won}</p>
          <button
            type="button"
            className="link mt-0.5 inline-flex min-h-11 items-center font-semibold text-teal"
            aria-label={`Share ${b.name}`}
            onClick={() => onShare(badgeSubject(b))}
          >
            Share
          </button>
        </>
      ) : (
        <p className="mt-0.5 text-[0.9375rem] text-ink-soft">
          {b.how}
          {b.need > 1 && (
            <span className="num mt-0.5 block font-semibold">
              {b.have} of {b.need}
            </span>
          )}
        </p>
      )}
    </li>
  );
}

export function TravelsView() {
  const hydrated = useAvara((s) => s.hydrated),
    trips = useAvara((s) => s.trips),
    arrival = useArrival(),
    [subject, setSubject] = useState<Subject | null>(null),
    [adding, setAdding] = useState(false);
  const done = finished(trips),
    all = badges(done);
  if (!hydrated || (!done.length && arrival === "coming"))
    return (
      <Sheet>
        <div className="wrap pt-10 pb-28">
          <Skeletons n={2} className="space-y-8" item="h-80" />
        </div>
      </Sheet>
    );
  if (!done.length && arrival === "failed")
    return (
      <Sheet>
        <Unreachable what="your trips" />
      </Sheet>
    );
  const won = all.filter((b) => b.by),
    ahead = all.filter((b) => !b.by);
  // Newest year first. Trips without a date go last.
  const years = [...new Set([...done].reverse().map((t) => t.startDate?.slice(0, 4) ?? ""))];
  return (
    <>
      <Sheet>
        <div className="wrap pt-6 pb-20 lg:pt-8 lg:pb-28">
          <SyncNote className="mb-6" />
          <Summary done={done} onShare={setSubject} onAdd={() => setAdding(true)} />
          {done.length > 0 && (
            <section aria-labelledby="trips" className="mt-16 lg:mt-20">
              <h2 id="trips" className="h-lg text-teal">
                Trip by trip
              </h2>
              <p className="mt-2 max-w-2xl text-ink-soft">
                A trip counts once its last day has passed. If you didn&rsquo;t go, say so under its three dots.
              </p>
              {years.map((y) => (
                <div key={y} className="mt-8 grid gap-x-10 lg:grid-cols-[9rem_minmax(0,1fr)]">
                  <h3 className="display num pt-5 text-4xl text-sunset-deep">{y || "Sometime"}</h3>
                  <ul className="divide-y divide-dashed divide-[#c9b988]">
                    {[...done]
                      .reverse()
                      .filter((t) => (t.startDate?.slice(0, 4) ?? "") === y)
                      .map((t, i) => (
                        <Row key={t.id} trip={t} i={i} onShare={setSubject} />
                      ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
        </div>
      </Sheet>
      <Sheet colour="sand">
        <section aria-labelledby="badges" className="wrap pt-10 pb-24 lg:pt-14 lg:pb-32">
          <h2 id="badges" className="h-lg text-teal">
            Badges
          </h2>
          <p className="mt-2 max-w-2xl">
            {won.length} of {all.length} so far. They come from trips you say you took, never from what you spend.
          </p>
          <ul className="mt-9 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-10 lg:gap-y-12">
            {[...won, ...ahead].map((b, i) => (
              <BadgeItem key={b.id} badge={b} i={i} onShare={setSubject} />
            ))}
          </ul>
        </section>
      </Sheet>
      <PastTrip open={adding} onClose={() => setAdding(false)} />
      <ShareCard subject={subject} onClose={() => setSubject(null)} />
    </>
  );
}
