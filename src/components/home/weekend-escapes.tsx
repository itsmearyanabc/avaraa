"use client";
import { Edge, Tape } from "@/components/brand/art";
import { Cutout } from "@/components/brand/cutout";
import { Doodle } from "@/components/brand/doodle";
import { Reveal } from "@/components/brand/scene";
import { BoardingPass } from "@/components/discovery/boarding-pass";
import { cities } from "@/data/cities";
import { weekends } from "@/data/weekends";
import { useHomeCity, useMounted } from "@/hooks";
import { addDays, dayLabel } from "@/lib/format";

/** Tear-off calendar turned to the coming Saturday. The date appears after hydration so it is always the visitor's. */
function TearOff({ sat }: { sat: Date | null }) {
  return (
    <div className="relative w-44 -rotate-3 sm:w-52">
      <div aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-2 bg-[#efe4bd] shadow-md" />
      <div
        className="sheet grain relative pb-5 text-center"
        style={{
          clipPath:
            "polygon(0 0,100% 0,100% 92%,93% 96%,84% 92%,73% 98%,62% 93%,50% 97%,39% 92%,27% 97%,15% 93%,7% 98%,0 94%)",
        }}
      >
        <div className="flex justify-around bg-sunset-deep py-2 font-bold text-paper">
          <span aria-hidden className="size-3 rounded-full bg-sun" />
          <span>{sat ? dayLabel(sat, { month: "long" }) : "\u00a0"}</span>
          <span aria-hidden className="size-3 rounded-full bg-sun" />
        </div>
        <p className="display num pt-3 text-[6.5rem] leading-[0.95] text-teal">{sat ? sat.getDate() : "\u00a0"}</p>
        <p className="font-bold">Saturday</p>
        <p className="hand mt-1 pb-3 text-xl text-sunset-deep">not at my desk</p>
      </div>
      <Doodle
        name="circle"
        crayon
        colour="#ff7248"
        width={6}
        delay={0.4}
        dur={1}
        stretch
        className="absolute top-12 left-1/2 h-28 w-40 -translate-x-1/2"
      />
    </div>
  );
}

export function WeekendEscapes() {
  const [home, setHome] = useHomeCity(),
    mounted = useMounted(),
    now = mounted ? new Date() : null;
  const sat = now && addDays(now, (6 - now.getDay() + 7) % 7 || 7),
    fri = sat && addDays(sat, -1);
  return (
    <section aria-labelledby="weekend-title" className="grain relative bg-sun pt-10 pb-24 lg:pt-16 lg:pb-36">
      <Edge colour="sun" flip />
      <div className="wrap">
        <h2 id="weekend-title" className="h-xl text-teal">
          <span className="block">Out of office.</span>Into the world.
        </h2>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 lg:mt-10 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <div className="relative flex items-end gap-4 sm:items-start sm:gap-6 lg:block">
            <Reveal kind="drop" from={-8}>
              <TearOff sat={sat} />
            </Reveal>
            <div className="sheet relative mt-8 hidden rotate-2 px-5 py-4 sm:block lg:mt-9 lg:ml-10">
              <Tape colour="ocean" className="-top-4 right-6 rotate-3" />
              <p className="border-b border-line pb-1.5 text-[0.9375rem]">
                <span className="text-ink-soft">Subject:</span> <strong>Automatic reply</strong>
              </p>
              <p className="hand mt-2 text-xl/snug text-teal">
                I&rsquo;m away until Monday with patchy signal and excellent snacks. If it&rsquo;s urgent, please check
                whether it really is.
              </p>
            </div>
            <Cutout
              name="vespa"
              sizes="(min-width:1024px) 330px, 200px"
              className="w-36 min-w-0 flex-1 max-w-60 sm:hidden lg:mt-8 lg:block lg:w-[20rem] lg:max-w-none"
            />
          </div>
          <div>
            <label className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg font-semibold">
              Leaving from
              <select
                className="field w-auto min-w-44 font-bold"
                value={home}
                onChange={(e) => setHome(e.target.value)}
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <ul className="max-sm:-mx-[clamp(1.125rem,4vw,3rem)] max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-[clamp(1.125rem,4vw,3rem)] max-sm:gap-4 max-sm:overflow-x-auto max-sm:px-[clamp(1.125rem,4vw,3rem)] max-sm:pb-3 max-sm:scrollbar-none sm:space-y-6">
              {weekends[home].map((p, i) => (
                <li
                  key={`${home}-${p.to}`}
                  className="a-rise max-sm:w-[86%] max-sm:shrink-0 max-sm:snap-start"
                  style={{ "--delay": `${i * 0.07}s` } as React.CSSProperties}
                >
                  <BoardingPass
                    from={home}
                    pick={p}
                    leave={
                      fri
                        ? `Out ${dayLabel(p.nights > 1 ? fri : sat!, { weekday: "short", day: "numeric", month: "short" })}`
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-xl text-[0.9375rem]">
              Estimates for one person: return travel, simple stays and food. These are sketches of a weekend, not
              tickets.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
