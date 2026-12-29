"use client";
import Link from "next/link";
import { Photo } from "@/components/brand/print";
import { clock, EventTicket, priceLine, savedEvent, STOCK } from "@/components/discovery/event-ticket";
import { SaveButton } from "@/components/discovery/save-button";
import { Button } from "@/components/ui/button";
import { DemoTag, Empty, Failure, Skeletons } from "@/components/ui/feedback";
import { cities, cityById } from "@/data/cities";
import { eventCategories } from "@/data/events";
import { useMounted } from "@/hooks";
import { useEvents } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { indiaToday } from "@/lib/event-date";
import { addDays, cx, dayLabel, isoDay, isSample, parseDay, plural } from "@/lib/format";
import type { EventQuery } from "@/services";
import type { AvaraEvent } from "@/types";

type Dated = AvaraEvent & { date: string };
const WHEN = [
  ["", "Any day"],
  ["week", "Next 7 days"],
  ["weekend", "This weekend"],
  ["month", "Next 30 days"],
] as const;
const CATS: Record<AvaraEvent["category"], string> = {
  Concert: "Concerts",
  "Live music": "Live music",
  Comedy: "Comedy",
  Festival: "Festivals",
  Workshop: "Workshops",
  Nightlife: "Nightlife",
};

/** The soonest event, printed large. */
function Headliner({ e }: { e: Dated }) {
  return (
    <article className="group relative drop-shadow-[0_16px_18px_rgb(0_0_0/.45)]">
      <div
        className={cx(
          "ticket grain grid text-teal-deep [--at:50%] [--n:0px] md:grid-cols-[1.25fr_1fr] md:[--at:55.6%] md:[--n:16px]",
          STOCK[e.category],
        )}
      >
        <div className="photo-img aspect-[16/10] md:aspect-auto md:min-h-[25rem]">
          <Photo id={e.photo} alt="" sizes="(min-width:768px) 55vw, 92vw" preload />
        </div>
        <div className="flex flex-col border-dotted border-teal-deep/55 px-5 pt-6 pb-6 max-md:border-t-4 sm:px-9 md:border-l-4 md:py-9">
          <p className="font-bold">{e.category}</p>
          <h2 className="display mt-1 text-[clamp(2.4rem,4.4vw,3.9rem)]">
            <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 after:content-['']">
              {e.title}
            </Link>
          </h2>
          <p className="mt-3 text-lg">{e.about}</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 font-medium">
            <div>
              <dt className="text-sm">When</dt>
              <dd className="font-bold">
                {dayLabel(parseDay(e.date))}, {clock(e.start)}
              </dd>
            </div>
            <div>
              <dt className="text-sm">Where</dt>
              <dd className="font-bold">
                {e.venue}, {cityById(e.city).name}
              </dd>
            </div>
          </dl>
          <div className="mt-auto flex items-center justify-between gap-4 pt-6">
            <p className="num text-xl font-bold">{priceLine(e)}</p>
            <SaveButton item={savedEvent(e)} />
          </div>
        </div>
      </div>
    </article>
  );
}

/** "This week", "Next week", "Later on", counted from today. */
function byWeek(list: Dated[], today: Date) {
  const week = isoDay(addDays(today, 7)),
    next = isoDay(addDays(today, 14));
  return (
    [
      ["This week", list.filter((e) => e.date < week)],
      ["Next week", list.filter((e) => e.date >= week && e.date < next)],
      ["Later on", list.filter((e) => e.date >= next)],
    ] as const
  ).filter(([, l]) => l.length);
}

/** `initial` and `drawnOn` are the list and the day the static page was drawn with. The browser brings both up to date. */
export function EventsView({ initial, drawnOn }: { initial: Dated[]; drawnOn: string }) {
  const [params, set] = useUrlState(),
    cat = eventCategories.find((c) => c === params.get("type")),
    city = cities.find((c) => c.id === params.get("city"))?.id ?? "",
    when = WHEN.find(([w]) => w === params.get("when"))?.[0] ?? "";
  const today = useMounted() ? indiaToday() : parseDay(drawnOn);
  const { data, isError, isPlaceholderData, refetch } = useEvents(
    { category: cat, city: city || undefined, when: (when || undefined) as EventQuery["when"] },
    initial,
  );
  const any = !!(cat || city || when),
    clear = () => set({ type: null, city: null, when: null }),
    lead = data?.[0],
    rest = data?.slice(1) ?? [];
  const select = "field w-auto border-0 bg-ivory font-semibold";
  return (
    <div className="wrap pb-10">
      <div
        role="group"
        aria-label="Type of event"
        className="-mx-[clamp(1.125rem,4vw,3rem)] mt-8 flex gap-2 overflow-x-auto px-[clamp(1.125rem,4vw,3rem)] py-1 scrollbar-none lg:flex-wrap"
      >
        <button type="button" className="slip shrink-0" aria-pressed={!cat} onClick={() => set({ type: null })}>
          Everything
        </button>
        {eventCategories.map((c) => (
          <button
            key={c}
            type="button"
            className="slip shrink-0"
            aria-pressed={cat === c}
            onClick={() => set({ type: cat === c ? null : c })}
          >
            {CATS[c]}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label>
          <span className="sr-only">City</span>
          <select
            className={cx(select, city && "bg-lime!")}
            value={city}
            onChange={(e) => set({ city: e.target.value })}
          >
            <option value="">Every city</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Dates</span>
          <select
            className={cx(select, when && "bg-lime!")}
            value={when}
            onChange={(e) => set({ when: e.target.value })}
          >
            {WHEN.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <p className="ml-1 text-lg" aria-live="polite">
          {data && <strong className="num">{plural(data.length, "event")}</strong>}
          {any && (
            <button
              type="button"
              onClick={clear}
              className="ml-3 min-h-11 font-semibold text-lime underline decoration-2 underline-offset-4"
            >
              Clear all
            </button>
          )}
        </p>
      </div>
      {data?.some(isSample) && (
        <DemoTag dark className="mt-5">
          Invented events, bands and venues. They show how this page works and can&rsquo;t be booked.
        </DemoTag>
      )}

      <div className={cx("mt-7 transition-opacity", isPlaceholderData && any && "opacity-60")}>
        {isError ? (
          <div className="on-light bg-ivory text-ink">
            <Failure retry={() => refetch()} what="events" />
          </div>
        ) : !data ? (
          <Skeletons n={3} className="space-y-6 opacity-30" item="h-60" />
        ) : !lead ? (
          <Empty
            art="moon"
            title="Quiet night"
            className="[&_h2]:text-lime! [&_p]:text-ivory/85!"
            action={
              <>
                <Button onClick={clear}>See everything</Button>
              </>
            }
          >
            Nothing matches all of that. Try another city, or any day.
          </Empty>
        ) : (
          <>
            <Headliner e={lead} />
            {byWeek(rest, today).map(([label, list]) => (
              <section key={label} aria-label={label} className="mt-14">
                <h2 className="h-lg text-lime">{label}</h2>
                <ul className="mt-5 grid gap-x-8 gap-y-6 lg:grid-cols-2">
                  {list.map((e) => (
                    <li key={e.slug}>
                      <EventTicket event={e} photo heading="h3" />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
