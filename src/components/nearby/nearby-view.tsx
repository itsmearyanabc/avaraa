"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bookmark, Check, Plus, Shuffle } from "lucide-react";
import { Tape } from "@/components/brand/art";
import { SaveButton } from "@/components/discovery/save-button";
import { SketchMap } from "@/components/discovery/sketch-map";
import { Button } from "@/components/ui/button";
import { Empty, Failure } from "@/components/ui/feedback";
import { Choices, CitySelect } from "@/components/ui/form";
import { cities, cityById } from "@/data/cities";
import { interests as INTERESTS, nearby } from "@/data/nearby";
import { useHomeCity } from "@/hooks";
import { useNearby } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, hours, inr, plural, uid } from "@/lib/format";
import { outing, SPENDS, TIMES } from "@/lib/nearby-plan";
import { SLOTS } from "@/lib/planner/generate";
import { useAvara } from "@/store";
import type { Interest, NearbyExperience, Slot } from "@/types";
import { Locate } from "./locate";

const LABEL: Record<Slot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "After dark",
};

function Row({ n, on, toggle }: { n: NearbyExperience; on: boolean; toggle: () => void }) {
  return (
    <li className="flex items-start gap-3 py-4 sm:gap-5">
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${n.title}, add to your outing`}
        onClick={toggle}
        className={cx(
          "mt-0.5 grid size-11 shrink-0 place-items-center rounded-[12px_15px_11px_16px] transition-colors",
          on
            ? "bg-lime text-teal shadow-[inset_0_0_0_2px_var(--color-teal)]"
            : "bg-paper text-teal shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:shadow-[inset_0_0_0_1.5px_var(--color-teal)]",
        )}
      >
        {on ? <Check size={20} strokeWidth={3} aria-hidden /> : <Plus size={20} strokeWidth={2.6} aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <h4 className="text-lg/snug font-bold">{n.title}</h4>
        <p className="text-ink-soft">{n.area}</p>
        <p className="hand text-lg/snug text-ink-soft">{n.note}</p>
      </div>
      <p className="num shrink-0 pt-0.5 text-right">
        <span className="block font-bold">{inr(n.cost)}</span>
        <span className="text-ink-soft">{hours(n.hours)}</span>
      </p>
      <SaveButton
        bare
        className="-mt-1 -mr-2 hidden sm:inline-grid"
        item={{
          key: `experience:${n.id}`,
          kind: "experience",
          ref: n.id,
          title: n.title,
          sub: `${n.area}, ${cityById(n.city).name}`,
          photo: `city-${n.city}`,
          href: `/nearby?city=${n.city}`,
        }}
      />
    </li>
  );
}

export function NearbyView({ initial }: { initial: NearbyExperience[] }) {
  const [params, set] = useUrlState(),
    [home, setHome] = useHomeCity(),
    router = useRouter(),
    keep = useAvara((s) => s.keepOuting),
    toast = useAvara((s) => s.toast);
  const [seed, setSeed] = useState(0),
    [mine, setMine] = useState<string[] | null>(null);
  const city = cities.find((c) => c.id === params.get("city"))?.id ?? home,
    time = TIMES.find((t) => t.id === params.get("time")) ?? TIMES[1],
    spend = SPENDS.find((s) => s.id === params.get("spend")) ?? SPENDS[1];
  const likes = (params.get("likes")?.split(",") ?? []).filter((x): x is Interest => INTERESTS.some((i) => i.id === x));
  const {
    data = [],
    isError,
    isPending,
    isPlaceholderData,
    refetch,
  } = useNearby({ city, maxCost: spend.max, maxHours: time.hours, interests: likes }, initial);

  // Until something is ticked by hand, Avara strings the outing together.
  const auto = outing(data, { hours: time.hours, cost: spend.max, interests: likes }, seed),
    picks = mine
      ? data.filter((n) => mine.includes(n.id)).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
      : auto.picks;
  const total = picks.reduce((s, n) => s + n.cost, 0),
    took = picks.reduce((s, n) => s + n.hours, 0),
    name = cityById(city).name;
  const change = (p: Record<string, string | null>) => {
    setMine(null);
    setSeed(0);
    set(p);
  };
  const pickCity = (id: string) => {
    setHome(id);
    change({ city: id });
  };
  const toggle = (id: string) => {
    const now = picks.map((p) => p.id);
    setMine(now.includes(id) ? now.filter((x) => x !== id) : [...now, id]);
  };
  const save = () => {
    keep({
      id: uid("out"),
      kind: "nearby",
      title: took > 6 ? `A day around ${name}` : `A few hours in ${name}`,
      city,
      steps: picks.map((p) => ({ title: p.title, note: p.note, cost: p.cost, area: p.area })),
      total,
      people: 1,
      createdAt: new Date().toISOString(),
    });
    toast("Kept in My Trips", { label: "See it", run: () => router.push("/my-trips?tab=saved") });
  };
  const over =
    took > time.hours
      ? `That's ${hours(took)}. A little more time than you have.`
      : total > spend.max
        ? `That's ${inr(total)}, over what you set.`
        : null;

  return (
    <div className="wrap grid items-start gap-x-14 gap-y-12 pt-10 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-14 lg:pb-32">
      <div className="space-y-5 lg:col-start-1">
        <div>
          <label htmlFor="near-city" className="mb-1.5 block font-semibold">
            Around
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <CitySelect
              id="near-city"
              cities={cities}
              value={city}
              onChange={(e) => pickCity(e.target.value)}
              className="w-auto! min-w-48"
            />
            <Locate onCity={pickCity} />
          </div>
        </div>
        <Choices
          legend="How long have you got?"
          options={TIMES.map((t) => ({ id: t.id, label: t.label }))}
          value={time.id}
          onChange={(v) => change({ time: v })}
        />
        <Choices
          legend="Money, per person"
          options={SPENDS.map((s) => ({ id: s.id, label: s.label }))}
          value={spend.id}
          onChange={(v) => change({ spend: v })}
        />
        <Choices
          legend="Leaning towards"
          multiple
          options={INTERESTS}
          value={likes}
          onChange={(i) =>
            change({ likes: (likes.includes(i) ? likes.filter((x) => x !== i) : [...likes, i]).join(",") })
          }
        />
      </div>

      <div className="lg:col-start-1">
        <h2 className="h-lg text-teal">Everything that fits</h2>
        <p className="mt-1 text-ink-soft" aria-live="polite">
          {plural(data.length, "idea")} in {name}. Tick the ones you like and we&rsquo;ll put them in order.
        </p>
        {isError ? (
          <Failure retry={() => refetch()} what="ideas nearby" />
        ) : !data.length && !isPending ? (
          <Empty
            art="compass"
            title="Nothing fits that exactly"
            action={
              <Button onClick={() => change({ time: "9", spend: "2000", likes: null })}>Loosen everything</Button>
            }
          >
            Give it a bit more time or money, or drop an interest.
          </Empty>
        ) : (
          <div className={cx("mt-6 space-y-8 transition-opacity", isPlaceholderData && "opacity-60")}>
            {SLOTS.map((s) => {
              const list = data.filter((n) => n.slot === s);
              return (
                list.length > 0 && (
                  <section key={s} aria-label={LABEL[s]}>
                    <h3 className="h-md text-teal">{LABEL[s]}</h3>
                    <ul className="mt-1 divide-y divide-dashed divide-[#c9b988]">
                      {list.map((n) => (
                        <Row key={n.id} n={n} on={picks.some((p) => p.id === n.id)} toggle={() => toggle(n.id)} />
                      ))}
                    </ul>
                  </section>
                )
              );
            })}
          </div>
        )}
      </div>

      <aside
        aria-label="Your outing"
        className="max-lg:row-start-2 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1"
      >
        <div className="sheet relative p-2.5 lg:rotate-[0.6deg]">
          <Tape colour="sunset" className="-top-4 left-10 -rotate-6" />
          <Tape colour="lime" className="-top-3 right-8 rotate-3" />
          <SketchMap
            place={city}
            frame={nearby.filter((n) => n.city === city).map((n) => n.coords)}
            pins={picks.map((p) => ({ id: p.id, label: p.area, coords: p.coords }))}
            title={
              picks.length
                ? `Sketch map of ${name} with ${plural(picks.length, "stop")}: ${picks.map((p) => p.area).join(", ")}`
                : `Sketch map of ${name}`
            }
          />
        </div>
        <div className="sheet relative z-10 -mt-5 ml-3 px-5 pt-4 sm:-mt-14 pb-5 sm:ml-12 sm:px-7" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="h-md text-teal">{mine ? "Your outing" : "We'd do this"}</h2>
            {picks.length > 0 && (
              <p className="num font-semibold">
                {hours(took)}, {total ? inr(total) : "free"}
              </p>
            )}
          </div>
          {picks.length ? (
            <ol className="mt-2 divide-y divide-dashed divide-[#c9b988]">
              {picks.map((p, i) => (
                <li key={p.id} className="flex gap-3 py-2.5">
                  <span
                    aria-hidden
                    className="num mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-sunset text-sm font-extrabold text-teal-deep"
                  >
                    {i + 1}
                  </span>
                  <p className="min-w-0 flex-1">
                    <strong className="block">{p.title}</strong>
                    <span className="text-ink-soft">
                      {LABEL[p.slot]}, {hours(p.hours)}
                    </span>
                  </p>
                  <p className="num font-semibold">{inr(p.cost)}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-3 text-ink-soft">
              {mine ? "Nothing picked. Tick something from the list." : "Nothing fits yet."}
            </p>
          )}
          {over && <p className="mt-1 font-semibold text-sunset-deep">{over}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {picks.length > 0 && (
              <Button small onClick={save}>
                <Bookmark size={17} strokeWidth={2.4} aria-hidden /> Keep this plan
              </Button>
            )}
            {data.length > 1 && (
              <Button
                small
                look="paper"
                onClick={() => {
                  setMine(null);
                  setSeed((s) => s + 1);
                }}
              >
                <Shuffle size={17} strokeWidth={2.4} aria-hidden /> {mine ? "Let Avara pick" : "Try another"}
              </Button>
            )}
          </div>
        </div>
        <p className="mt-3 ml-3 text-sm text-ink-soft sm:ml-12">
          Sketch map, not to scale. Costs are rough. Check timings before you go.
        </p>
      </aside>
    </div>
  );
}
