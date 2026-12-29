"use client";
import { Edge } from "@/components/brand/art";
import { EventTicket } from "@/components/discovery/event-ticket";
import { useEvents } from "@/hooks/use-api";
import type { AvaraEvent } from "@/types";

export function MoreEvents({ event: e }: { event: AvaraEvent }) {
  const { data = [] } = useEvents({}),
    list = data
      .filter((x) => x.slug !== e.slug)
      .map((x) => ({ x, n: (x.city === e.city ? 2 : 0) + (x.category === e.category ? 1.5 : 0) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((v) => v.x);
  if (!list.length) return null;
  return (
    <section aria-labelledby="more-events" className="relative bg-sand pt-10 pb-20 lg:pt-14 lg:pb-28">
      <Edge colour="sand" />
      <div className="wrap">
        <h2 id="more-events" className="h-lg text-teal">
          Or one of these
        </h2>
        <ul className="mt-6 grid gap-x-8 gap-y-6 lg:grid-cols-2">
          {list.map((x) => (
            <li key={x.slug}>
              <EventTicket event={x} photo />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
