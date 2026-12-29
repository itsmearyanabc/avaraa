"use client";
import Link from "next/link";
import { useState } from "react";
import { BudgetLines } from "@/components/planner/budget-lines";
import { Choices, Field, Stepper } from "@/components/ui/form";
import { cities } from "@/data/cities";
import { useHomeCity } from "@/hooks";
import { roughCost, tierLabel } from "@/lib/budget";
import { money, plural } from "@/lib/format";
import type { StayTier } from "@/types";

/** Live cost estimate. Change the starting city, days, people or comfort and the receipt adds itself up again. */
export function CostSketch({ slug, name, days: [min, max] }: { slug: string; name: string; days: [number, number] }) {
  const [home, setHome] = useHomeCity(),
    [days, setDays] = useState(min),
    [people, setPeople] = useState(2),
    [tier, setTier] = useState<StayTier>("mid"),
    c = roughCost({ from: home, slug, days, tier, people });
  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
      <div className="space-y-5">
        <Field label="Starting from" className="max-w-xs">
          {(p) => (
            <select {...p} className="field" value={home} onChange={(e) => setHome(e.target.value)}>
              {cities.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="flex flex-wrap gap-5">
          <Stepper label="Days" value={days} max={Math.max(12, max)} onChange={setDays} />
          <Stepper label="People" value={people} onChange={setPeople} />
        </div>
        <Choices
          legend="Comfort"
          options={(Object.keys(tierLabel) as StayTier[]).map((id) => ({ id, label: tierLabel[id] }))}
          value={tier}
          onChange={setTier}
        />
      </div>
      <div
        className="sheet relative px-5 pt-5 pb-7 sm:px-7"
        style={{
          clipPath:
            "polygon(0 0,100% 0,100% 98%,95% 100%,90% 98%,85% 100%,80% 98%,75% 100%,70% 98%,65% 100%,60% 98%,55% 100%,50% 98%,45% 100%,40% 98%,35% 100%,30% 98%,25% 100%,20% 98%,15% 100%,10% 98%,5% 100%,0 98%)",
        }}
      >
        <BudgetLines lines={c.lines} />
        <div
          className="mt-3 flex items-baseline justify-between gap-4 border-t-3 border-double border-teal pt-3"
          aria-live="polite"
        >
          <p className="font-bold">About, for {people === 1 ? "one" : people}</p>
          <p className="text-right">
            <strong className="num text-2xl text-teal">{money(c.total)}</strong>
            {people > 1 && <span className="num block text-ink-soft">{money(c.total / people)} each</span>}
          </p>
        </div>
        <Link
          href={`/plan?${new URLSearchParams({ q: `${plural(days, "day")} in ${name}`, to: slug, from: home, days: String(days), people: String(people), budget: String(Math.ceil(c.total / 1000) * 1000) })}`}
          className="btn mt-5 w-full"
        >
          Plan this trip
        </Link>
        <p className="mt-3 text-center text-sm text-ink-soft">An estimate, not a quote. Fares and rooms move around.</p>
      </div>
    </div>
  );
}
