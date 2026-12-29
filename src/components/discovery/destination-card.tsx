import Link from "next/link";
import { Tape } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { Postmark } from "@/components/brand/stamp";
import { cx, money } from "@/lib/format";
import type { Destination, SavedItem } from "@/types";
import { SaveButton } from "./save-button";

export const savedDestination = (d: Destination): Omit<SavedItem, "at"> => ({
  key: `destination:${d.slug}`,
  kind: "destination",
  ref: d.slug,
  title: d.name,
  sub: d.state === d.name ? d.tags[0] : d.state,
  photo: d.photos[0],
  href: `/destinations/${d.slug}`,
});
/** Lowest sensible spend per person on the ground. Travel is priced separately, once we know the starting city. */
export const groundCost = (d: Destination, days = d.days[0]) => d.perDay.budget * days;
export const stayLength = (d: Destination) => `${d.days[0]} to ${d.days[1]} days`;

/** Goa is in Goa, so say something more useful there. */
export const whereabouts = (d: Destination) =>
  d.state === d.name ? `${d.tags[0]}, ${d.tags[1].toLowerCase()}` : `${d.state}. ${d.tags[0]}`;

type Look = "print" | "polaroid" | "postcard" | "poster";
interface Props {
  d: Destination;
  look?: Look;
  tilt?: number;
  tape?: "lime" | "sunset" | "ocean" | "sun";
  photo?: number;
  sizes?: string;
  className?: string;
  heading?: "h2" | "h3";
  note?: string;
  preload?: boolean;
}

const Facts = ({ d, className }: { d: Destination; className?: string }) => (
  <dl className={cx("flex flex-wrap gap-x-4 gap-y-0.5 text-[0.9375rem]", className)}>
    <div>
      <dt className="sr-only">Suggested length</dt>
      <dd className="font-semibold">{stayLength(d)}</dd>
    </div>
    <div>
      <dt className="sr-only">Estimated cost per person, before travel</dt>
      <dd className="num font-semibold">from {money(groundCost(d))}</dd>
    </div>
  </dl>
);

/** One place, four kinds of paper. The photograph may sit crooked; the information never does. */
export function DestinationCard({
  d,
  look = "print",
  tilt = 0,
  tape,
  photo = 0,
  sizes = "(min-width:1024px) 300px, 78vw",
  className,
  heading: H = "h3",
  note,
  preload,
}: Props) {
  const link = (
    <Link href={`/destinations/${d.slug}`} className="after:absolute after:inset-0 after:content-['']">
      {d.name}
    </Link>
  );
  const img = <Photo id={d.photos[photo] ?? d.photos[0]} alt="" sizes={sizes} preload={preload} />;
  const save = <SaveButton item={savedDestination(d)} />;

  if (look === "postcard")
    return (
      <article
        className={cx(
          "group @container sheet grain relative p-2.5 transition-[rotate,translate] duration-500 ease-paper hover:-translate-y-1 lg:hover:rotate-0!",
          className,
        )}
        style={{ rotate: `${tilt}deg` }}
      >
        <div className="grid h-full @md:grid-cols-[1.5fr_1fr]">
          <div className="photo-img aspect-[4/3] @md:aspect-auto @md:min-h-80">{img}</div>
          <div className="relative flex flex-col px-3 pt-4 pb-2 @md:pl-5">
            <div className="mb-4 hidden items-start justify-end @md:flex">
              <Postmark className="-mr-6 w-28 self-center" />
              <div className="rotate-2 drop-shadow-[0_1px_1.5px_rgb(6_38_40/.5)]">
                <div className="stamp-edge w-[5.5rem]">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Photo id={d.photos[1] ?? d.photos[0]} alt="" sizes="88px" />
                  </div>
                </div>
              </div>
            </div>
            <H className="h-md text-teal">{link}</H>
            <p className="border-b border-line pb-1.5 text-ink-soft">{d.state === d.name ? "India" : d.state}</p>
            <p className="border-b border-line py-1.5 text-ink-soft">
              {d.tags[0]}, {d.tags[1].toLowerCase()}
            </p>
            <Facts d={d} className="flex-col border-b border-line py-1.5" />
            <div className="mt-auto flex items-end justify-between gap-2 pt-2">
              <p className="hand text-lg/snug text-teal">{note ?? d.note}</p>
              {save}
            </div>
          </div>
        </div>
      </article>
    );

  if (look === "poster")
    return (
      <article
        className={cx(
          "group grain relative flex flex-col bg-teal p-3 text-ivory shadow-[0_14px_26px_-14px_rgb(6_38_40/.7)] transition-[rotate,translate] duration-500 ease-paper hover:-translate-y-1 lg:hover:rotate-0!",
          className,
        )}
        style={{ rotate: `${tilt}deg` }}
      >
        {tape && <Tape colour={tape} className="-top-4 left-1/2 -ml-13" />}
        <div className="photo-img aspect-[4/5]">{img}</div>
        <div className="absolute top-5 right-5">{save}</div>
        <H className="display mt-3 text-[2.6rem] text-lime">{link}</H>
        <p className="font-medium">{whereabouts(d)}</p>
        <Facts d={d} className="mt-1 pb-1" />
      </article>
    );

  return (
    <article className={cx("group relative", className)}>
      <div
        className="photo relative transition-[rotate,translate] duration-500 ease-paper group-hover:-translate-y-1 group-hover:rotate-0!"
        style={{ rotate: `${tilt}deg` }}
      >
        {tape && <Tape colour={tape} className="-top-4 left-1/2 -ml-13" style={{ rotate: `${-tilt * 1.4 - 2}deg` }} />}
        <div className={cx("photo-img", look === "polaroid" ? "aspect-square" : "aspect-[4/3]")}>{img}</div>
        <p className="hand px-1 pt-1.5 pb-2 text-lg leading-snug text-teal">{note ?? d.note}</p>
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <H className="h-md text-teal">{link}</H>
          <p className="text-ink-soft">{whereabouts(d)}</p>
          <Facts d={d} className="mt-0.5" />
        </div>
        {save}
      </div>
    </article>
  );
}
