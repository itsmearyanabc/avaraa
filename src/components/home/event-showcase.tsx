"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Art, Edge, Strip } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Photo } from "@/components/brand/print";
import { Scene } from "@/components/brand/scene";
import { EventTicket } from "@/components/discovery/event-ticket";
import { DemoTag, Skeletons } from "@/components/ui/feedback";
import { eventCategories } from "@/data/events";
import { useEvents } from "@/hooks/use-api";
import { cx, isSample } from "@/lib/format";
import type { EventCategory } from "@/types";

const PLURAL: Record<EventCategory, string> = {
  Concert: "Concerts",
  "Live music": "Live music",
  Comedy: "Comedy",
  Festival: "Festivals",
  Workshop: "Workshops",
  Nightlife: "Nightlife",
};
/** Position, size and twinkle delay. Stars that would sit on text at narrow widths only come out on wide screens. */
const STARS = [
  ["2.5%", "5%", 26, 0, 1],
  ["61%", "4%", 22, 0.8, 1],
  ["52%", "16%", 30, 0.3, 1],
  ["72%", "9%", 24, 1.2, 1],
  ["94%", "26%", 26, 0.6, 0],
  ["3%", "48%", 20, 1.5, 1],
] as const;

/** A woven festival wristband, clasp and all. */
const Wristband = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 420 54" className={className} aria-hidden>
    <path d="M0 9 L352 5 L352 47 L0 45 Z" fill="#ff7248" />
    <path d="M0 14 L352 10 M0 40 L352 42" stroke="#ffd65a" strokeWidth="4" strokeDasharray="9 7" />
    <text x="24" y="34" fontSize="21" fontWeight="800" letterSpacing="3" fill="#fffdf3" fontFamily="var(--font-dm)">
      LIFE HAPPENS OUTSIDE
    </text>
    <path d="M352 9 L404 3 L396 14 L418 20 L398 28 L412 40 L352 44 Z" fill="#ff7248" />
    <rect x="336" y="0" width="24" height="54" rx="6" fill="#ccfb48" />
    <circle cx="348" cy="27" r="4.5" fill="#014046" />
  </svg>
);

export function EventShowcase() {
  const [cat, setCat] = useState<EventCategory | "">(""),
    { data, isPending, isError, refetch } = useEvents({ category: cat || undefined }),
    shown = data?.slice(0, 4) ?? [];
  return (
    <section
      aria-labelledby="events-title"
      className="on-dark grain relative bg-teal pt-10 pb-44 text-ivory lg:pt-16 lg:pb-64"
    >
      <Edge colour="teal" />
      <Scene className="pointer-events-none absolute inset-0 -z-[1] overflow-clip">
        <div className="absolute inset-0 bg-[radial-gradient(38rem_30rem_at_84%_8rem,rgb(255_214_90/.26),transparent_70%),radial-gradient(60rem_26rem_at_50%_100%,rgb(204_251_72/.2),transparent_72%)]" />
        <Art name="moon" sizes="200px" className="absolute top-10 right-[6%] w-24 lg:top-14 lg:right-[9%] lg:w-44" />
        {STARS.map(([left, top, w, delay, wide]) => (
          <span
            key={left}
            className={cx("loop a-twinkle absolute text-sun", !!wide && "max-lg:hidden")}
            style={{ left, top, width: w, "--delay": `${-delay}s` } as React.CSSProperties}
          >
            <Doodle name="star" boil={false} draw={false} className="w-full" />
          </span>
        ))}
        <Strip name="skyline" tile={1100} still className="bottom-9 h-44 opacity-70 lg:bottom-16 lg:h-60" />
        <Strip name="crowd" tile={900} still className="bottom-0 h-28 lg:h-36" />
      </Scene>
      <div className="wrap">
        <h2 id="events-title" className="h-xl max-w-[11ch] text-lime">
          Tonight looks interesting.
        </h2>
        <div
          className="mt-6 -mr-[clamp(1.125rem,4vw,3rem)] flex gap-2 overflow-x-auto pr-5 pb-1 scrollbar-none sm:mr-0 sm:flex-wrap"
          role="group"
          aria-label="Event type"
        >
          <button type="button" className="slip shrink-0" aria-pressed={!cat} onClick={() => setCat("")}>
            Everything
          </button>
          {eventCategories.map((c) => (
            <button
              key={c}
              type="button"
              className="slip shrink-0"
              aria-pressed={cat === c}
              onClick={() => setCat(cat === c ? "" : c)}
            >
              {PLURAL[c]}
            </button>
          ))}
        </div>
        <div className="mt-9 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
          <div className="relative mx-auto w-[88%] max-w-sm -rotate-2 lg:mx-0 lg:w-full lg:max-w-none">
            {/* Gig poster, torn off a wall */}
            <div className="relative drop-shadow-[0_18px_18px_rgb(0_0_0/.45)]">
              <div
                className="grain relative bg-[#ffefc4] p-3 pb-9"
                style={{
                  clipPath:
                    "polygon(1% 1%, 22% 0, 47% 1.2%, 71% 0, 99% 1.4%, 98.6% 24%, 100% 47%, 98.8% 71%, 99.6% 91%, 90% 94%, 82% 92.6%, 71% 97%, 60% 95%, 49% 99%, 37% 96.4%, 24% 99.4%, 12% 97%, 0 99%, 1% 66%, 0 31%)",
                }}
              >
                <div className="photo-img aspect-[4/5]">
                  <Photo id="event-concert" sizes="(min-width:1024px) 400px, 80vw" />
                </div>
                <p className="display absolute inset-x-6 bottom-20 text-[clamp(2.6rem,11vw,3.9rem)] text-lime">
                  Stay for one more song.
                </p>
              </div>
            </div>
            <Wristband className="absolute -right-5 bottom-6 w-60 -rotate-6 sm:-right-8 sm:w-[21rem]" />
          </div>
          <div aria-live="polite">
            {isPending ? (
              <Skeletons n={4} className="space-y-5" item="h-32 opacity-20" />
            ) : isError ? (
              <p>
                Couldn&rsquo;t load events.{" "}
                <button type="button" className="link font-bold" onClick={() => refetch()}>
                  Try again
                </button>
              </p>
            ) : shown.length ? (
              <ul className="space-y-5">
                {shown.map((e, i) => (
                  <li key={e.slug} className="a-rise" style={{ "--delay": `${i * 0.06}s` } as React.CSSProperties}>
                    <EventTicket event={e} photo />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-lg">Nothing in this category right now. Try another one.</p>
            )}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <Link href={cat ? `/events?type=${encodeURIComponent(cat)}` : "/events"} className="btn">
                See what&rsquo;s on <ArrowRight size={18} strokeWidth={2.6} aria-hidden />
              </Link>
              {shown.some(isSample) && (
                <DemoTag dark className="max-w-xs items-start">
                  Sample events with invented names. They show how listings work and can&rsquo;t be booked.
                </DemoTag>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
