"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { Edge } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { AvaraLogo } from "@/components/brand/logo";
import { useReduced } from "@/hooks";
import { useAvara } from "@/store";

const COLS = [
  {
    title: "Avara",
    links: [
      ["Plan a trip", "/plan"],
      ["My trips", "/my-trips"],
      ["Date planner", "/date-night"],
      ["Saved places", "/saved"],
      ["Travel agencies", "/agencies"],
      ["Get the app", "/#app"],
    ],
  },
  {
    title: "Explore",
    links: [
      ["Destinations", "/explore"],
      ["Experiences nearby", "/nearby"],
      ["Stays", "/stays"],
      ["Events", "/events"],
      ["Beaches", "/explore?mood=beach"],
    ],
  },
  {
    title: "Support",
    links: [
      ["Safety centre", "/safety"],
      ["Help and support", "/help"],
      ["Partner registration", "/help#partners"],
      ["Privacy policy", "/privacy"],
      ["Terms and conditions", "/terms"],
      ["Photo credits", "/credits"],
    ],
  },
];
const SOCIAL = ["Instagram", "YouTube", "X"];

/** Waves and clouds drift for as long as they are on screen, so there has to be a way to stop them. */
function MotionToggle() {
  const still = useAvara((s) => s.still),
    setStill = useAvara((s) => s.setStill),
    reduced = useReduced();
  if (reduced) return null;
  const Icon = still ? Play : Pause;
  return (
    <button
      type="button"
      onClick={() => setStill(!still)}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 hover:underline hover:decoration-lime hover:decoration-2 hover:underline-offset-4"
    >
      <Icon className="size-4" aria-hidden />
      {still ? "Play moving artwork" : "Pause moving artwork"}
    </button>
  );
}

/** Screens that work like an app keep the whole window, so the footer stays out of their way. */
const WITHOUT_FOOTER = ["/plan"];

export function Footer() {
  const path = usePathname();
  if (WITHOUT_FOOTER.includes(path)) return null;
  return (
    <footer className="on-dark grain relative mt-auto bg-teal text-ivory">
      <Edge colour="teal" />
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 pt-10 pb-8 sm:grid-cols-3 sm:gap-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:pt-14">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <AvaraLogo className="w-52" />
          <p className="hand mt-3 inline-block text-2xl text-ivory">Made for the days you&rsquo;ll remember.</p>
          <Doodle name="wave" className="mt-2 h-5 w-28 text-lime" />
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-bold text-lime">{c.title}</h2>
            <ul className="mt-2">
              {c.links.map(([l, h]) => (
                <li key={h}>
                  <Link
                    href={h}
                    className="inline-flex min-h-10 items-center hover:underline hover:decoration-lime hover:decoration-2 hover:underline-offset-4"
                  >
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t-2 border-dashed border-ivory/20 py-4 text-[0.9375rem]">
        <p className="py-2">© Avara. This build uses demonstration data.</p>
        <MotionToggle />
        <ul className="flex gap-5 py-2" aria-label="Social media">
          {SOCIAL.map((s) => (
            <li key={s}>
              <span title="Account link to be added before launch" className="text-ivory/80">
                {s} <span className="sr-only">(coming soon)</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
