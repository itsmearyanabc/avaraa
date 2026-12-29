import Link from "next/link";
import { Photo } from "@/components/brand/print";
import { cx, money } from "@/lib/format";
import type { Destination } from "@/types";
import { groundCost, savedDestination, stayLength, whereabouts } from "./destination-card";
import { SaveButton } from "./save-button";

/** Compact line for map lists and pickers. */
export function PlaceRow({
  d,
  index,
  active,
  onFocus,
  heading: H = "h3",
}: {
  d: Destination;
  index?: number;
  active?: boolean;
  onFocus?: () => void;
  heading?: "h2" | "h3";
}) {
  return (
    <article
      onMouseEnter={onFocus}
      onFocus={onFocus}
      className={cx(
        "group relative flex items-center gap-4 py-3 pr-1 transition-colors",
        active && "bg-lime/35 shadow-[-0.75rem_0_0_rgb(204_251_72/.35),0.75rem_0_0_rgb(204_251_72/.35)]",
      )}
    >
      <div className="photo-img size-20 shrink-0 shadow-[0_0_0_4px_var(--color-paper),0_6px_12px_-4px_rgb(6_38_40/.5)] sm:size-24">
        <Photo id={d.photos[0]} alt="" sizes="96px" />
      </div>
      <div className="min-w-0 flex-1">
        <H className="display text-[1.35rem] text-teal">
          <Link href={`/destinations/${d.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {index !== undefined && <span className="num mr-2 text-sunset-deep">{index}</span>}
            {d.name}
          </Link>
        </H>
        <p className="truncate text-ink-soft">{whereabouts(d)}</p>
        <p className="num text-[0.9375rem] font-semibold">
          {stayLength(d)}, from {money(groundCost(d))}
        </p>
      </div>
      <SaveButton item={savedDestination(d)} />
    </article>
  );
}
