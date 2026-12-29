import Link from "next/link";
import { Photo } from "@/components/brand/print";
import { cityById } from "@/data/cities";
import { cx, inr, MONTHS, parseDay } from "@/lib/format";
import type { AvaraEvent, SavedItem } from "@/types";
import { SaveButton } from "./save-button";

export const savedEvent = (e: AvaraEvent): Omit<SavedItem, "at"> => ({
  key: `event:${e.slug}`,
  kind: "event",
  ref: e.slug,
  title: e.title,
  sub: `${e.category}, ${cityById(e.city).name}`,
  photo: e.photo,
  href: `/events/${e.slug}`,
});
export const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "pm" : "am"}`;
};
export const soldOut = (e: AvaraEvent) => e.tickets.every((t) => t.state === "sold-out");
/** Lowest price still on sale, or the word that there is none. */
export const priceLine = (e: AvaraEvent) =>
  soldOut(e)
    ? "Sold out"
    : `from ${inr(Math.min(...e.tickets.filter((t) => t.state !== "sold-out").map((t) => t.price)))}`;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Every category keeps one stock colour, on the homepage and on the events page. */
export const STOCK: Record<AvaraEvent["category"], string> = {
  Concert: "bg-sunset",
  "Live music": "bg-sun",
  Comedy: "bg-lime",
  Festival: "bg-ocean",
  Workshop: "bg-[#f3c9a9]",
  Nightlife: "bg-[#ff9d80]",
};

/** A physical ticket: date stub, perforation, details. */
export function EventTicket({
  event: e,
  photo,
  className,
  heading: H = "h3",
}: {
  event: AvaraEvent & { date: string };
  photo?: boolean;
  className?: string;
  heading?: "h2" | "h3";
}) {
  const d = parseDay(e.date);
  return (
    <article
      className={cx(
        "group relative drop-shadow-[0_6px_7px_rgb(0_0_0/.35)] transition-transform duration-300 ease-paper hover:-translate-y-0.5",
        className,
      )}
    >
      <div
        className={cx(
          "ticket grain grid grid-cols-[4.9rem_minmax(0,1fr)] text-teal-deep [--at:4.9rem] sm:grid-cols-[6.2rem_minmax(0,1fr)] sm:[--at:6.2rem]",
          photo && "sm:grid-cols-[6.2rem_minmax(0,1fr)_9rem]",
          STOCK[e.category],
        )}
      >
        <time dateTime={e.date} className="flex flex-col items-center justify-center py-4 text-center leading-none">
          <span className="text-sm font-bold">{DAYS[d.getDay()]}</span>
          <span className="display num my-1 text-[2.4rem] sm:text-5xl">{d.getDate()}</span>
          <span className="text-sm font-bold">{MONTHS[d.getMonth()]}</span>
        </time>
        <div className="perf flex min-w-0 items-center gap-2 py-4 pr-3 pl-4 sm:pl-5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{e.category}</p>
            <H className="display text-[1.4rem] sm:text-[1.65rem]">
              <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 after:content-['']">
                {e.title}
              </Link>
            </H>
            <p className="mt-0.5 text-[0.9375rem] font-medium">
              {e.area}, {cityById(e.city).name}
            </p>
            <p className="num text-[0.9375rem] font-medium">
              {clock(e.start)}, {priceLine(e)}
            </p>
          </div>
          <SaveButton item={savedEvent(e)} />
        </div>
        {photo && (
          <div className="photo-img hidden sm:block">
            <Photo id={e.photo} alt="" sizes="144px" />
          </div>
        )}
      </div>
    </article>
  );
}
