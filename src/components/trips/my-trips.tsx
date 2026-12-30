"use client";
import type { ReactNode } from "react";
import { SyncNote, Unreachable } from "@/components/account/sync-note";
import { ButtonLink } from "@/components/ui/button";
import { Empty, Skeletons } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useArrival } from "@/hooks/use-account";
import { useUrlState } from "@/hooks/use-url-state";
import { plural } from "@/lib/format";
import { tier, totals } from "@/lib/travels";
import { stageOf } from "@/lib/trip-stage";
import { useAvara } from "@/store";
import type { Trip } from "@/types";
import { MemoryCard, NextTrip, OutingNote, TripRow } from "./trip-cards";

const TABS = ["upcoming", "drafts", "saved", "completed", "shared"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = {
  upcoming: "Upcoming",
  drafts: "Drafts",
  saved: "Saved plans",
  completed: "Completed",
  shared: "Shared",
};
const TILT = [-2.2, 1.6, -1.2, 2.4],
  TAPE = ["lime", "sunset", undefined, "ocean"] as const;
const soonest = (a: Trip, b: Trip) => (a.startDate ?? "").localeCompare(b.startDate ?? "");

const Rows = ({ list, tag, heading }: { list: Trip[]; tag?: (t: Trip) => string; heading?: "h2" | "h3" }) => (
  <ul className="divide-y divide-dashed divide-[#c9b988]">
    {list.map((t, i) => (
      <li key={t.id}>
        <TripRow trip={t} tilt={TILT[i % 4]} tag={tag?.(t)} heading={heading} />
      </li>
    ))}
  </ul>
);

export function MyTrips() {
  const [params, set, ready] = useUrlState(),
    hydrated = useAvara((s) => s.hydrated),
    trips = useAvara((s) => s.trips),
    outings = useAvara((s) => s.outings),
    arrival = useArrival();
  const nothing = !trips.length && !outings.length;
  if (!hydrated || !ready || (nothing && arrival === "coming"))
    return (
      <div className="wrap pt-24 pb-28">
        <Skeletons n={3} className="space-y-5" item="h-44" />
      </div>
    );
  if (nothing && arrival === "failed") return <Unreachable what="your trips" />;

  const by = (s: Trip["status"]) => trips.filter((t) => stageOf(t) === s);
  const upcoming = by("upcoming").sort(soonest),
    drafts = by("draft"),
    kept = by("saved"),
    done = by("completed").sort((a, b) => soonest(b, a)),
    shared = trips.filter((t) => t.shared);
  const count: Record<Tab, number> = {
    upcoming: upcoming.length,
    drafts: drafts.length,
    saved: kept.length + outings.length,
    completed: done.length,
    shared: shared.length,
  };
  const asked = params.get("tab") as Tab | null,
    tab = asked && TABS.includes(asked) ? asked : (TABS.find((t) => count[t] > 0) ?? "upcoming");

  const view: Record<Tab, () => ReactNode> = {
    upcoming: () =>
      upcoming.length ? (
        <>
          <NextTrip trip={upcoming[0]} />
          {upcoming.length > 1 && (
            <div className="mt-12">
              <h2 className="h-md text-teal">After that</h2>
              <Rows list={upcoming.slice(1)} heading="h3" />
            </div>
          )}
        </>
      ) : (
        <Empty
          art="backpack"
          title="Nothing on the calendar"
          action={
            <>
              <ButtonLink href="/plan">Plan with Avara</ButtonLink>
              <ButtonLink look="paper" href="/nearby">
                Just a few hours?
              </ButtonLink>
            </>
          }
        >
          Your leave application is waiting. Save a plan with a start date and it shows up here.
        </Empty>
      ),
    drafts: () =>
      drafts.length ? (
        <Rows list={drafts} />
      ) : (
        <Empty art="compass" title="No half-finished plans" action={<ButtonLink href="/plan">Start one</ButtonLink>}>
          Every plan you make lands here first. Leave it half done, we won&rsquo;t judge.
        </Empty>
      ),
    saved: () =>
      count.saved ? (
        <>
          {kept.length > 0 && <Rows list={kept} />}
          {outings.length > 0 && (
            <ul className="mt-8 grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
              {outings.map((o) => (
                <li key={o.id}>
                  <OutingNote outing={o} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <Empty
          art="tent"
          title="No plans kept yet"
          action={
            <>
              <ButtonLink href="/plan">Plan a trip</ButtonLink>
              <ButtonLink look="paper" href="/date-night">
                Plan a date
              </ButtonLink>
            </>
          }
        >
          Trips without a date, evenings out and free afternoons are kept here until you&rsquo;re ready.
        </Empty>
      ),
    completed: () =>
      done.length ? (
        <>
          <div className="mb-9 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b-2 border-dashed border-line pb-7">
            <p className="text-lg">
              <strong className="text-teal">{tier(done.length).name}.</strong> {plural(done.length, "trip")} and{" "}
              {plural(totals(done).days, "day")} away so far.
            </p>
            <ButtonLink href="/travels">See your badges</ButtonLink>
          </div>
          <ul className="grid gap-x-8 gap-y-12 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((t, i) => (
              <li key={t.id}>
                <MemoryCard trip={t} tilt={TILT[i % 4]} tape={TAPE[i % 4]} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty
          art="camera"
          title="No stories yet"
          action={
            <>
              <ButtonLink href="/explore">Find a place</ButtonLink>
              <ButtonLink look="paper" href="/travels">
                Add a past trip
              </ButtonLink>
            </>
          }
        >
          Trips move here once their last day has passed. Come back with sand in your shoes.
        </Empty>
      ),
    shared: () =>
      shared.length ? (
        <Rows list={shared} tag={(t) => (t.fromLink ? "Sent to you" : "You shared this")} />
      ) : (
        <Empty
          art="boat"
          title="Nobody's in on it yet"
          action={
            <ButtonLink look="paper" href="/my-trips?tab=drafts">
              See your plans
            </ButtonLink>
          }
        >
          Open a trip and tap Share. The whole plan travels inside the link, no account needed.
        </Empty>
      ),
  };
  return (
    <div className="wrap pt-8 pb-24 lg:pt-10 lg:pb-32">
      <SyncNote className="mb-6" />
      <Tabs
        label="Your trips"
        value={tab}
        onChange={(t) => set({ tab: t })}
        tabs={TABS.map((id) => ({ id, label: LABEL[id], count: count[id] }))}
        listClassName="-mx-[clamp(1.125rem,4vw,3rem)] border-b-2 border-line px-[clamp(1.125rem,4vw,3rem)] lg:mx-0 lg:px-0"
      >
        {(t) => <div className="pt-8">{view[t]()}</div>}
      </Tabs>
    </div>
  );
}
