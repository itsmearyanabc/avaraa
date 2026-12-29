"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import { Edge, Tape } from "@/components/brand/art";
import { Button } from "@/components/ui/button";
import { Choices, CitySelect } from "@/components/ui/form";
import { SketchMap } from "@/components/discovery/sketch-map";
import { cities, cityById } from "@/data/cities";
import { interests as INTERESTS, nearby } from "@/data/nearby";
import { useHomeCity } from "@/hooks";
import { useNearby } from "@/hooks/use-api";
import { hours, inr, plural } from "@/lib/format";
import { outing, SPENDS, TIMES, type SpendId, type TimeId } from "@/lib/nearby-plan";
import type { Interest } from "@/types";

const SLOT = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" } as const;

export function FewHours() {
  const [home, setHome] = useHomeCity(),
    [time, setTime] = useState<TimeId>("4"),
    [spend, setSpend] = useState<SpendId>("1000"),
    [likes, setLikes] = useState<Interest[]>([]),
    [seed, setSeed] = useState(0);
  const limit = { hours: TIMES.find((t) => t.id === time)!.hours, cost: SPENDS.find((s) => s.id === spend)!.max };
  const { data = [], isFetching } = useNearby({
    city: home,
    maxCost: limit.cost,
    maxHours: limit.hours,
    interests: likes,
  });
  const plan = outing(data, { ...limit, interests: likes }, seed),
    city = cityById(home).name,
    all = nearby.filter((n) => n.city === home);
  const more = `/nearby?${new URLSearchParams({ city: home, time, spend, ...(likes.length ? { likes: likes.join(",") } : {}) })}`;

  return (
    <section aria-labelledby="hours-title" className="grain relative bg-sand pt-10 pb-20 lg:pt-16 lg:pb-32">
      <Edge colour="sand" />
      <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
        <div>
          <h2 id="hours-title" className="h-xl text-teal">
            Got a few hours?
          </h2>
          <p className="mt-3 max-w-md text-lg">
            Leave the leave application for later. Tell us how long you have and we&rsquo;ll string something together.
          </p>
          <div className="mt-6 space-y-5">
            <label className="block max-w-xs font-semibold">
              Around
              <CitySelect
                cities={cities}
                value={home}
                onChange={(e) => {
                  setHome(e.target.value);
                  setSeed(0);
                }}
                className="mt-1.5"
              />
            </label>
            <Choices
              legend="Time"
              options={TIMES.map((t) => ({ id: t.id, label: t.label }))}
              value={time}
              onChange={setTime}
            />
            <Choices
              legend="Money, per person"
              options={SPENDS.map((s) => ({ id: s.id, label: s.label }))}
              value={spend}
              onChange={setSpend}
            />
            <Choices
              legend="Leaning towards"
              multiple
              options={INTERESTS}
              value={likes}
              onChange={(i) => setLikes(likes.includes(i) ? likes.filter((x) => x !== i) : [...likes, i])}
            />
          </div>
        </div>

        <div className="relative lg:pt-2">
          <div className="sheet relative p-2.5 lg:rotate-[0.8deg]">
            <Tape colour="sunset" className="-top-4 left-10 -rotate-6" />
            <Tape colour="lime" className="-top-3 right-8 rotate-3" />
            <SketchMap
              place={home}
              frame={all.map((n) => n.coords)}
              pins={plan.picks.map((p) => ({ id: p.id, label: p.area, coords: p.coords }))}
              title={
                plan.picks.length
                  ? `Sketch map of ${city} with ${plural(plan.picks.length, "stop")}: ${plan.picks.map((p) => p.area).join(", ")}`
                  : `Sketch map of ${city}`
              }
            />
          </div>
          <div
            className="sheet relative z-10 -mt-5 ml-3 sm:-mt-14 px-5 pt-4 pb-5 sm:ml-12 sm:px-7 lg:-mr-3 lg:ml-20 lg:-rotate-[0.6deg]"
            aria-live="polite"
            aria-busy={isFetching}
          >
            {plan.picks.length ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="h-md text-teal">
                    Your {limit.hours > 6 ? "day" : "few hours"} in {city}
                  </h3>
                  <p className="num font-semibold">
                    {hours(plan.hours)}, {plan.cost ? inr(plan.cost) : "free"}
                  </p>
                </div>
                <ol className="mt-2 divide-y divide-dashed divide-[#c9b988]">
                  {plan.picks.map((p, i) => (
                    <li key={p.id} className="flex gap-3 py-2.5">
                      <span
                        aria-hidden
                        className="num mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-sunset text-sm font-extrabold text-teal-deep"
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{p.title}</p>
                        <p className="hand text-lg/snug text-ink-soft">{p.note}</p>
                      </div>
                      <p className="num shrink-0 text-right text-[0.9375rem]">
                        <span className="block font-semibold">{inr(p.cost)}</span>
                        <span className="text-ink-soft">{SLOT[p.slot]}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="py-3">
                <strong className="block text-lg">Nothing fits that exactly.</strong> Give it a little more time or
                money, or drop an interest.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              {plan.picks.length > 0 && data.length > plan.picks.length && (
                <Button look="teal" small onClick={() => setSeed((s) => s + 1)}>
                  <Shuffle size={17} strokeWidth={2.4} aria-hidden /> Try another
                </Button>
              )}
              <Link href={more} className="link inline-flex min-h-11 items-center gap-1.5 font-bold text-teal">
                Everything in {city} <ArrowRight size={17} strokeWidth={2.6} aria-hidden />
              </Link>
            </div>
          </div>
          <p className="mt-3 ml-3 text-sm text-ink-soft sm:ml-12 lg:ml-20">
            Sketch map, not to scale. Costs are rough. Check timings before you go.
          </p>
        </div>
      </div>
    </section>
  );
}
