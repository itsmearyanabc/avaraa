import Link from "next/link";
import { Photo } from "@/components/brand/print";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import type { WeekendPick } from "@/data/weekends";
import { hours, money, plural } from "@/lib/format";
import { travelLeg } from "@/lib/budget";
import { asset } from "@/lib/site";

/** Return travel plus simple days on the ground, for one person. */
export function weekendCost(from: string, p: WeekendPick) {
  const d = destinationBySlug(p.to)!;
  const oneWay =
    p.by === "Flight"
      ? travelLeg(cityById(from).coords, d.coords, true).cost
      : p.by === "Ferry"
        ? 450
        : p.by === "Train"
          ? p.km * 1.2
          : p.km * 2.1;
  return Math.round((oneWay * 2 + d.perDay.budget * (p.nights + 0.5)) / 100) * 100;
}

export function BoardingPass({ from, pick, leave }: { from: string; pick: WeekendPick; leave?: string }) {
  const d = destinationBySlug(pick.to)!,
    origin = cityById(from).name;
  const href = `/plan?${new URLSearchParams({ q: `${pick.nights + 1} days in ${d.name}`, from, to: d.slug, days: String(pick.nights + 1) })}`;
  const facts = [
    ["Distance", `${pick.km} km`],
    ["Time", hours(pick.hours)],
    ["By", pick.by],
    ["Around", money(weekendCost(from, pick))],
  ];
  return (
    <article className="group relative drop-shadow-[0_6px_6px_rgb(90_60_0/.28)]">
      <div className="ticket relative grid overflow-hidden bg-paper [--n:0px] sm:[--n:11px] sm:grid-cols-[9.5rem_minmax(0,1fr)_8.75rem] sm:[--at:calc(100%-8.75rem)]">
        <div className="photo-img aspect-[16/8] sm:aspect-auto">
          <Photo id={d.photos[0]} alt="" sizes="(min-width:640px) 152px, 92vw" />
        </div>
        <div className="min-w-0 px-5 pt-4 pb-3 sm:pb-4">
          <h3 className="display flex flex-wrap items-center gap-x-3 text-2xl text-teal sm:text-[1.7rem]">
            <span>{origin}</span>
            <svg aria-hidden viewBox="0 0 90 26" className="h-6 w-20 shrink-0 overflow-visible">
              <path
                d="M3 18 C24 4 62 4 87 18"
                fill="none"
                stroke="#ff7248"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeDasharray="1 7.5"
              />
              <image
                href={asset("/illustrations/plane.webp")}
                width="28"
                height="24"
                x="-4"
                y="-2"
                className="pass-plane"
              />
            </svg>
            <span>
              <span className="sr-only">to </span>
              {d.name}
            </span>
          </h3>
          <dl className="mt-3 grid grid-cols-[repeat(4,auto)] justify-between gap-x-2 max-sm:text-[0.9375rem] sm:grid-cols-4 sm:gap-x-3">
            {facts.map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-sm text-ink-soft">{k}</dt>
                <dd className="num font-bold whitespace-nowrap">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex items-center justify-between gap-3 border-t-3 border-dotted border-[#c9b988] px-5 py-3 sm:flex-col sm:items-start sm:justify-center sm:border-t-0 sm:border-l-3 sm:px-4">
          <p>
            <span className="display block text-xl text-teal">{plural(pick.nights, "night")}</span>
            {leave && <span className="hand text-lg/tight text-ink-soft">{leave}</span>}
          </p>
          <Link href={href} className="btn btn-sm after:absolute after:-inset-[100vmax] after:content-['']">
            Plan it
            <span className="sr-only">
              , {origin} to {d.name}
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
