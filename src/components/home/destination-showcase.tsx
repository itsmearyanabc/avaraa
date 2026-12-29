import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Edge } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Reveal } from "@/components/brand/scene";
import { DestinationCard } from "@/components/discovery/destination-card";
import { destinationBySlug, destinations } from "@/data/destinations";

type Card = Omit<Parameters<typeof DestinationCard>[0], "d"> & { slug: string; cell: string };
const SPREAD: Card[] = [
  { slug: "udaipur", look: "postcard", tilt: -1.2, cell: "lg:col-span-6", sizes: "(min-width:1024px) 420px, 78vw" },
  { slug: "varkala", look: "polaroid", tilt: 2.2, tape: "sunset", cell: "lg:col-span-3" },
  { slug: "kasol", look: "poster", tilt: 1.4, tape: "sun", cell: "lg:col-span-3 lg:row-span-2" },
  { slug: "manali", look: "polaroid", tilt: -2, tape: "lime", photo: 2, cell: "lg:col-span-3" },
  { slug: "pondicherry", look: "polaroid", tilt: 1.6, cell: "lg:col-span-3 lg:mt-8" },
  { slug: "andaman", look: "polaroid", tilt: -1.4, tape: "ocean", cell: "lg:col-span-3" },
  { slug: "coorg", look: "polaroid", tilt: 1.8, photo: 1, tape: "sun", cell: "lg:col-span-3 lg:mt-6" },
  { slug: "ladakh", look: "postcard", tilt: 1, cell: "lg:col-span-6", sizes: "(min-width:1024px) 420px, 78vw" },
  { slug: "meghalaya", look: "polaroid", tilt: -2.2, photo: 1, tape: "lime", cell: "lg:col-span-3 lg:mt-3" },
];

export function DestinationShowcase() {
  return (
    <section aria-labelledby="places-title" className="grain relative bg-sky pt-12 pb-24 lg:pt-16 lg:pb-36">
      <Edge colour="sky" flip />
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 id="places-title" className="h-xl max-w-[12ch] text-teal">
            Places worth packing for.
          </h2>
          <p className="max-w-xs pb-1 text-lg">Rough costs are per person on the ground, before you add travel.</p>
        </div>
      </div>
      {/* One set of cards: a swipeable stack on phones, a scrapbook spread on large screens. */}
      <div className="wrap max-lg:max-w-none max-lg:px-0">
        <ul className="mt-9 flex snap-x snap-mandatory scroll-px-5 gap-7 overflow-x-auto px-5 pt-5 pb-4 scrollbar-none lg:mt-10 lg:grid lg:snap-none lg:grid-cols-12 lg:gap-x-8 lg:gap-y-14 lg:overflow-visible lg:px-0">
          {SPREAD.map(({ slug, cell, ...c }) => (
            <li key={slug} className={`w-[76vw] max-w-[21rem] shrink-0 snap-start lg:w-auto lg:max-w-none ${cell}`}>
              <DestinationCard d={destinationBySlug(slug)!} {...c} />
              {slug === "kasol" && (
                <Reveal className="mt-10 hidden pl-3 lg:block">
                  <p className="hand max-w-52 text-2xl leading-snug text-teal">
                    Can&rsquo;t pick? Tell us your budget and we&rsquo;ll pick for you.
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <Doodle name="arrowLong" className="h-10 w-28 text-sunset" />
                    <Link href="/plan?q=Surprise+me" className="link font-bold text-teal">
                      Surprise me
                    </Link>
                  </div>
                </Reveal>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-8 px-5 lg:mt-14 lg:px-0">
          <Link href="/explore" className="btn btn-teal">
            See all {destinations.length} places <ArrowRight size={18} strokeWidth={2.6} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
