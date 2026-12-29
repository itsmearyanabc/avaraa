"use client";
import { Art } from "@/components/brand/art";
import { packingFor } from "@/data/packing";
import { destinationBySlug } from "@/data/destinations";
import { cx } from "@/lib/format";
import type { Trip } from "@/types";

/** Tick something off and its sticker lands on the suitcase. */
export function PackingList({ trip, onToggle }: { trip: Trip; onToggle: (id: string) => void }) {
  const list = packingFor([...new Set(trip.destinations.flatMap((s) => destinationBySlug(s)!.moods))]),
    done = list.filter((p) => trip.packed.includes(p.id));
  return (
    <div className="grid items-center gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative mx-auto w-full max-w-sm">
        <Art name="suitcase-bare" sizes="(min-width:768px) 380px, 88vw" className="h-auto w-full" />
        {done.map((p) => {
          const [x, y, w, tilt] = p.spot;
          return (
            <div
              key={p.id}
              className="a-drop absolute"
              style={
                { left: `${x}%`, top: `${y}%`, width: `${w}%`, "--from": `${tilt * 2.4}deg` } as React.CSSProperties
              }
            >
              <Art
                name={p.art}
                sizes="80px"
                className="die-cut h-auto w-full -translate-x-1/2 -translate-y-1/2"
                style={{ rotate: `${tilt}deg` }}
              />
            </div>
          );
        })}
      </div>
      <div>
        <p className="hand text-xl text-ink-soft" aria-live="polite">
          {done.length === list.length
            ? "All packed. Now leave the house."
            : done.length
              ? `${done.length} of ${list.length} in the bag`
              : "Empty for now. That's normal."}
        </p>
        <ul className="mt-2 divide-y divide-dashed divide-[#c9b988]">
          {list.map((p) => {
            const on = trip.packed.includes(p.id);
            return (
              <li key={p.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3.5 py-2">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => onToggle(p.id)}
                    className="size-5 shrink-0 accent-teal"
                  />
                  <span className={cx(on && "text-ink-soft line-through decoration-ocean-deep/60")}>{p.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
