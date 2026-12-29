"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Edge } from "@/components/brand/art";
import { BudgetCard } from "@/components/planner/budget-card";
import { Days } from "@/components/planner/day-timeline";
import { TripMap } from "@/components/planner/trip-map";
import { Button, ButtonLink } from "@/components/ui/button";
import { DemoTag, Empty } from "@/components/ui/feedback";
import { isSample } from "@/lib/format";
import { unpackTrip } from "@/lib/share";
import { tripHref } from "@/lib/site";
import { useAvara } from "@/store";
import type { Trip } from "@/types";
import { TripCover } from "./trip-parts";

/** Opens a plan that arrived inside a link. Nothing is stored until the visitor chooses to keep it. */
export function SharedTrip() {
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined),
    upsert = useAvara((s) => s.upsertTrip),
    toast = useAvara((s) => s.toast),
    router = useRouter();
  useEffect(() => {
    let live = true;
    const read = () =>
      void unpackTrip(window.location.hash.slice(1)).then((t) => {
        if (live) setTrip(t);
      });
    read();
    window.addEventListener("hashchange", read);
    return () => {
      live = false;
      window.removeEventListener("hashchange", read);
    };
  }, []);
  if (trip === undefined)
    return (
      <div aria-busy="true">
        <span className="sr-only" role="status">
          Unfolding the plan
        </span>
        <div className="skeleton h-[28rem]" />
      </div>
    );
  if (!trip)
    return (
      <Empty
        heading="h1"
        art="boat"
        className="py-28"
        title="This link lost its way"
        action={
          <>
            <ButtonLink href="/plan">Plan your own</ButtonLink>
            <ButtonLink look="paper" href="/explore">
              Look around
            </ButtonLink>
          </>
        }
      >
        Part of the address is missing or damaged. Messaging apps sometimes cut long links short, so ask for it again as
        text.
      </Empty>
    );
  return (
    <>
      <TripCover trip={trip} />
      <section className="grain relative bg-ivory pt-20 pb-20 lg:pb-28">
        <Edge colour="ivory" />
        <div className="wrap">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <p className="text-lg">Someone wants you to come along.</p>
            <Button
              onClick={() => {
                upsert(trip);
                toast("Saved to your trips");
                router.push(tripHref(trip.id));
              }}
            >
              Keep a copy
            </Button>
          </div>
          <div className="mt-12 grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <Days trip={trip} className="space-y-12" />
            <aside aria-label="Route and budget" className="space-y-6">
              <section className="sheet relative p-5">
                <h2 className="h-md mb-3 text-teal">The route</h2>
                <TripMap trip={trip} />
              </section>
              <section className="sheet relative p-5">
                <h2 className="h-md mb-3 text-teal">What it comes to</h2>
                <BudgetCard trip={trip} />
              </section>
            </aside>
          </div>
          {isSample(trip) && (
            <DemoTag className="mt-10">Demo plan. Costs are estimates and nothing here is booked.</DemoTag>
          )}
        </div>
      </section>
    </>
  );
}
