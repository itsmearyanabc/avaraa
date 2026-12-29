import Link from "next/link";
import { Photo } from "@/components/brand/print";
import { DemoTag, Verified } from "@/components/ui/feedback";
import { destinationBySlug } from "@/data/destinations";
import { cx, isSample, money } from "@/lib/format";
import type { SavedItem, Stay } from "@/types";
import { SaveButton } from "./save-button";

export const savedStay = (s: Stay): Omit<SavedItem, "at"> => ({
  key: `stay:${s.slug}`,
  kind: "stay",
  ref: s.slug,
  title: s.name,
  sub: `${s.kind}, ${destinationBySlug(s.destination)!.name}`,
  photo: s.photos[0],
  href: `/stays/${s.slug}`,
});

/** A key-tag card: one straight photograph, plain facts, no tilt. Stays are where people compare. */
export function StayCard({
  stay: s,
  className,
  sizes = "(min-width:1024px) 380px, (min-width:640px) 46vw, 92vw",
  heading: H = "h3",
}: {
  stay: Stay;
  className?: string;
  sizes?: string;
  heading?: "h2" | "h3";
}) {
  return (
    <article className={cx("group sheet relative flex flex-col", className)}>
      <div className="photo-img aspect-[3/2]">
        <Photo id={s.photos[0]} alt="" sizes={sizes} />
      </div>
      <SaveButton item={savedStay(s)} className="absolute! top-3 right-3" />
      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
        <p className="text-ink-soft">
          {s.kind}, {destinationBySlug(s.destination)!.name}
        </p>
        <H className="display text-[1.6rem] text-teal">
          <Link href={`/stays/${s.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {s.name}
          </Link>
        </H>
        <p className="mt-1.5 line-clamp-2">{s.about}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-4">
          <p className="num">
            <strong className="text-xl">{money(s.pricePerNight)}</strong> <span className="text-ink-soft">a night</span>
          </p>
          <Verified record={s.verification} />
        </div>
        {isSample(s) && <DemoTag className="mt-2" />}
      </div>
    </article>
  );
}
