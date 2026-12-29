import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Art, Strip } from "@/components/brand/art";
import { Cutout } from "@/components/brand/cutout";
import { Doodle } from "@/components/brand/doodle";
import { FlightPath } from "@/components/brand/flight";
import { Print } from "@/components/brand/print";
import { Scene } from "@/components/brand/scene";
import { PlanningNote } from "./planning-note";

const PROMPTS = [
  ["Take me to the beach", "/plan?q=Take+me+to+the+beach+for+3+days"],
  ["Plan a weekend escape", "/plan?q=Plan+a+weekend+escape"],
  ["Surprise me", "/plan?q=Surprise+me"],
  ["Plan a date", "/date-night"],
  ["I want mountains", "/plan?q=I+want+mountains,+4+days"],
  ["Something near me", "/nearby"],
];

/** A paper-cut beach, built in layers from sky to sand. Real photographs are taped on top. */
export function VacationHero() {
  return (
    <section aria-labelledby="hero-title" className="grain relative isolate overflow-clip bg-sky">
      <Scene eager className="absolute inset-0 -z-10">
        {/* Sky */}
        <Art
          name="sun"
          eager
          sizes="(min-width:1024px) 430px, 260px"
          className="loop a-spin absolute -top-6 -right-16 w-60 sm:right-8 sm:w-72 lg:top-10 lg:right-auto lg:left-[49%] lg:w-[25rem]"
          style={{ "--dur": "90s" } as React.CSSProperties}
        />
        <Art
          name="cloud-1"
          eager
          sizes="260px"
          className="loop a-drift absolute top-[47%] -left-16 w-52 lg:top-[36%] lg:hidden min-[90rem]:block min-[90rem]:-left-28 2xl:left-4 2xl:w-64"
          style={{ "--dur": "46s", "--drift": "40px" } as React.CSSProperties}
        />
        <Art
          name="cloud-3"
          sizes="160px"
          className="loop a-drift absolute top-7 left-[43%] hidden w-36 xl:block"
          style={{ "--dur": "60s", "--drift": "-50px" } as React.CSSProperties}
        />
        {/* Horizon and sea. Each strip sits on its own sheet of paper. */}
        <Art
          name="hills"
          sizes="900px"
          className="absolute bottom-[21.5rem] -left-[24%] w-[46rem] max-w-none sm:w-[74rem] lg:bottom-[19rem] lg:left-[38%] lg:w-[max(64rem,66vw)]"
        />
        <Strip name="wave-1" className="bottom-0 h-[23rem] lg:h-[21rem]" dur={64} />
        <Art
          name="boat"
          sizes="130px"
          className="loop a-bob absolute bottom-[20rem] left-[62%] hidden w-24 sm:block lg:hidden"
        />
        <Strip name="wave-2" className="bottom-0 h-[19.5rem] lg:h-[17.4rem]" dur={52} reverse />
        <Art
          name="boat"
          sizes="150px"
          className="loop a-bob absolute bottom-[12.4rem] left-[54%] hidden w-32 lg:block"
        />
        <Strip name="wave-3" className="bottom-0 h-[15.6rem] lg:h-[13.6rem]" dur={44} />
        <Art name="boat" sizes="100px" className="loop a-bob absolute bottom-[11rem] left-[7%] w-20 sm:hidden" />
        <Strip name="wave-4" className="bottom-0 h-[11.8rem] lg:h-[10rem]" dur={38} reverse />
        <Strip name="sand" tile={1600} still className="bottom-0 h-[8.4rem] lg:h-[7.4rem]" />
      </Scene>

      <div className="wrap relative grid grid-cols-[minmax(0,1fr)] gap-x-10 pt-14 pb-8 lg:min-h-[min(52rem,calc(100svh-4.75rem))] lg:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] lg:content-between lg:pt-[4.5rem] lg:pb-9">
        <div className="relative z-20">
          <h1
            id="hero-title"
            className="display whitespace-nowrap text-teal"
            style={{ fontSize: "clamp(3rem, min(15.2vw, 4.4rem + 3.7vw), 9.6rem)" }}
          >
            Life happens
            <span className="relative -mt-[0.03em] ml-[0.03em] block w-fit -rotate-2">
              outside.
              <Doodle
                name="underline"
                stretch
                crayon
                colour="#ff7248"
                width={11}
                dur={1.1}
                delay={0.5}
                className="absolute -bottom-[0.13em] left-0 h-[0.2em] w-[96%]"
              />
            </span>
          </h1>
          <p className="mt-6 max-w-[27rem] text-lg font-medium text-ink sm:text-xl lg:mt-8">
            From spontaneous plans to unforgettable getaways. Let&rsquo;s find somewhere to go.
          </p>
          <PlanningNote className="mt-9 max-w-[39rem] lg:mt-8" />
          <div className="mt-5 -mr-4 flex gap-2 overflow-x-auto pr-4 pb-2 scrollbar-none sm:mr-0 sm:flex-wrap sm:overflow-visible lg:max-w-[42rem]">
            {PROMPTS.map(([l, h]) => (
              <Link key={l} href={h} className="slip shrink-0 shadow-[0_3px_8px_-3px_rgb(6_38_40/.5)]!">
                {l}
              </Link>
            ))}
          </div>
          <Link href="/explore" className="btn btn-paper btn-sm mt-3 w-fit">
            Explore places <ArrowRight size={18} strokeWidth={2.6} aria-hidden />
          </Link>
        </div>

        {/* Collage */}
        <Scene eager className="relative mt-4 h-[15.5rem] sm:h-[19rem] lg:mt-0 lg:h-auto">
          <div className="absolute top-4 right-0 z-10 hidden w-[19rem] lg:block xl:w-[24rem]">
            <Print
              id="goa-2"
              tilt={4}
              tape="lime"
              caption={<span className="block pl-16 xl:pl-20">Nobody wanted to leave.</span>}
              sizes="(min-width:1280px) 384px, (min-width:1024px) 304px, 1px"
              preload
            />
          </div>
          <div className="absolute top-[13rem] -left-10 z-10 hidden w-52 lg:block xl:-left-4 xl:w-60">
            <Print id="ladakh-2" tilt={-7} tape="ocean" ratio="1/1" sizes="256px" caption="6 am, no traffic" />
          </div>
          <Art
            name="palm"
            eager
            sizes="(min-width:1024px) 420px, 240px"
            className="loop a-sway absolute -right-10 bottom-0 w-52 sm:w-60 lg:-right-16 lg:-bottom-2 lg:w-[23rem]"
            style={{ "--dur": "7s", "--sway": "0.8deg" } as React.CSSProperties}
          />
          <div className="absolute -bottom-2 left-1/2 z-20 w-[17.5rem] -translate-x-[62%] sm:w-80 lg:-bottom-5 lg:left-auto lg:right-8 lg:w-[25rem] lg:translate-x-0">
            <Cutout name="ambassador" eager sizes="(min-width:1024px) 400px, 300px" className="w-full" />
          </div>
          <Art name="starfish" sizes="70px" className="absolute bottom-0 left-2 w-14 -rotate-12 lg:-left-4 lg:w-16" />
        </Scene>
      </div>
      <FlightPath
        className="absolute top-0 left-1/2 z-40 hidden w-[90rem] -translate-x-1/2 lg:block"
        box={[1440, 620]}
        d="M650 336 C720 372 792 330 770 268 C752 218 690 236 706 288 C728 356 900 300 934 178 C952 110 1010 62 1092 44"
        plane={92}
        colour="#ff7248"
      />
      <Scene
        eager
        className="pointer-events-none absolute -top-3 -right-8 z-30 hidden w-[19rem] lg:block 3xl:w-[26rem]"
      >
        <Art
          name="fronds"
          eager
          sizes="(min-width:1024px) 420px, 1px"
          className="loop a-sway w-full"
          style={{ "--dur": "6s", "--sway": "1.1deg", "--origin": "100% 0" } as React.CSSProperties}
        />
      </Scene>
    </section>
  );
}
