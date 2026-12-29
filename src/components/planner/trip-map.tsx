"use client";
import { useState } from "react";
import { IndiaMap } from "@/components/discovery/india-map";
import { SketchMap } from "@/components/discovery/sketch-map";
import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/tabs";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { cx, listOf } from "@/lib/format";
import { partsOf } from "@/lib/planner/edit";
import type { Trip } from "@/types";

/** Route across the country: home, each stop, and back. */
export function RouteMap({ trip, className, text }: { trip: Trip; className?: string; text?: number }) {
  const home = cityById(trip.from),
    stops = trip.destinations.map((s) => destinationBySlug(s)!);
  return (
    <IndiaMap
      title={`Route from ${home.name} to ${listOf(stops.map((s) => s.name))} and back`}
      home={{ id: home.id, label: home.name, coords: home.coords }}
      pins={stops.map((d) => ({ id: d.slug, label: d.name, coords: d.coords }))}
      route
      numbered={stops.length > 1}
      text={text}
      className={className}
    />
  );
}

const water = { borderRadius: "6px 11px 7px 12px" };

/** Small route map that unfolds into a larger one with a sketch for every day. */
export function TripMap({ trip, className }: { trip: Trip; className?: string }) {
  const [open, setOpen] = useState(false),
    [view, setView] = useState("route"),
    n = Math.min(view === "route" ? -1 : Number(view), trip.days.length - 1);
  const day = trip.days[n],
    d = day && destinationBySlug(day.destination)!,
    pins = day
      ? partsOf(day)
          .things.filter((i) => i.coords)
          .map((i) => ({ id: i.id, label: i.title, coords: i.coords! }))
      : [];
  return (
    <div className={className}>
      <div className="grain group relative overflow-hidden bg-[#a9e4e4] p-4" style={water}>
        <RouteMap
          trip={trip}
          text={30}
          className="mx-auto max-w-[17rem] transition-transform duration-500 ease-paper group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-paper btn-sm relative z-10 -mt-10 ml-auto flex w-fit after:absolute after:-inset-[100vmax] after:content-['']"
        >
          Unfold the map
        </button>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={trip.title}
        className="w-[min(54rem,calc(100vw-1.5rem))]! max-h-[calc(100dvh-1.5rem)]!"
      >
        <Tabs
          label="Map view"
          value={n < 0 ? "route" : String(n)}
          onChange={setView}
          tabs={[
            { id: "route", label: "Whole trip" },
            ...trip.days.map((_, i) => ({ id: String(i), label: `Day ${i + 1}` })),
          ]}
        >
          {() => (
            <div className="bg-paper p-2.5">
              {!day ? (
                <div className="grain bg-[#a9e4e4] p-4" style={water}>
                  <RouteMap trip={trip} className="mx-auto max-w-[min(34rem,62dvh)]" />
                </div>
              ) : pins.length ? (
                <SketchMap
                  key={day.id}
                  place={d.slug}
                  frame={d.activities.map((a) => a.coords)}
                  pins={pins}
                  bottom={50}
                  title={`Sketch map of day ${n + 1}: ${listOf(pins.map((p) => p.label))}`}
                />
              ) : (
                <p className="hand px-6 py-20 text-center text-2xl text-ink-soft">No pins today. Wander.</p>
              )}
              <p className={cx("px-1 pt-2.5 text-sm text-ink-soft")}>
                {day ? `${day.title}, ${d.name}. ` : ""}Sketch map, not to scale. Check a live map for directions.
              </p>
            </div>
          )}
        </Tabs>
      </Dialog>
    </div>
  );
}
