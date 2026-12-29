"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bookmark, RefreshCw, Send, Shuffle } from "lucide-react";
import { Art, Strip, Tape } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Print } from "@/components/brand/print";
import { FlightPath } from "@/components/brand/flight";
import { Scene } from "@/components/brand/scene";
import { Button } from "@/components/ui/button";
import { Failure } from "@/components/ui/feedback";
import { Choices, CitySelect, Field, Range } from "@/components/ui/form";
import { cities, cityById } from "@/data/cities";
import { useHomeCity, useMounted } from "@/hooks";
import { useUrlState } from "@/hooks/use-url-state";
import { dayLabel, isoDay, money, parseDay, uid } from "@/lib/format";
import { api, type DatePlan, type DatePlanInput, type DateStep } from "@/services";
import { useAvara } from "@/store";
import type { Interest } from "@/types";

type Opt<T> = { id: T; label: string }[];
const TIME: Opt<DatePlanInput["time"]> = [
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
  { id: "night", label: "Night" },
];
const VIBE: Opt<DatePlanInput["vibe"]> = [
  { id: "easy", label: "Easy" },
  { id: "romantic", label: "Romantic" },
  { id: "playful", label: "Playful" },
  { id: "adventurous", label: "Adventurous" },
];
const FOOD: Opt<DatePlanInput["food"]> = [
  { id: "anything", label: "Anything" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "seafood", label: "Seafood" },
];
const LIKES: Opt<Interest> = [
  { id: "nature", label: "Walk and talk" },
  { id: "culture", label: "Look at things" },
  { id: "music", label: "Hear live music" },
  { id: "active", label: "Get moving" },
  { id: "slow", label: "Sit somewhere nice" },
];
const GO: Opt<DatePlanInput["transport"]> = [
  { id: "walk", label: "On foot" },
  { id: "auto", label: "Auto or metro" },
  { id: "car", label: "Cab" },
];
const PART: Record<DateStep["part"], string> = { start: "To begin", food: "To eat", end: "To end" };
const HEART = "M150 236 C40 160 14 96 58 52 C98 14 142 46 150 86 C158 46 202 14 242 52 C286 96 260 160 150 236";

const NO_DIET: string[] = [];

const STARS = [
  ["52.5%", "5%", 24, 0],
  ["76%", "4%", 20, 0.8],
  ["75.5%", "15%", 26, 0.3],
  ["94.5%", "4%", 22, 1.2],
  ["92.5%", "15%", 18, 0.6],
] as const;

function Waiting({ city }: { city: string }) {
  return (
    <div className="grid min-h-[26rem] place-items-center text-center">
      <div>
        <FlightPath
          loop
          d={HEART}
          box={[300, 260]}
          plane={62}
          dur={3.2}
          delay={0}
          stroke={6}
          className="mx-auto w-60"
        />
        <p role="status" className="hand mt-4 text-2xl text-teal">
          Thinking about {city}...
        </p>
      </div>
    </div>
  );
}

const Blank = () => (
  <div className="flex min-h-[26rem] flex-col items-center justify-center text-center">
    <Art name="date" sizes="260px" className="h-44 w-auto" />
    <h2 className="h-md mt-5 text-teal">The evening goes here</h2>
    <p className="hand mt-1 max-w-xs text-xl/snug text-ink-soft">
      Tell us a little. We&rsquo;ll pretend it was your idea.
    </p>
  </div>
);

/** The finished evening. Every part can be swapped on its own. */
function Letter({
  plan,
  input,
  busy,
  swap,
  again,
}: {
  plan: DatePlan;
  input: DatePlanInput;
  busy: boolean;
  swap: (p: DateStep["part"]) => void;
  again: () => void;
}) {
  const keep = useAvara((s) => s.keepOuting),
    toast = useAvara((s) => s.toast),
    router = useRouter(),
    city = cityById(input.city).name,
    when = input.date
      ? dayLabel(parseDay(input.date), { weekday: "long", day: "numeric", month: "long" })
      : "whenever you like";
  const text = [
    `${plan.title}. ${input.date ? when : "Soon"}, ${city}.`,
    ...plan.steps.map((s) => `${s.time}: ${s.title}${s.area ? ` (${s.area})` : ""}`),
    "You in?",
  ].join("\n");
  const invite = async () => {
    try {
      if ("share" in navigator && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast("Invite copied. Be brave.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("Copying is blocked in this browser.");
    }
  };
  const save = () => {
    keep({
      id: uid("date"),
      kind: "date",
      title: plan.title,
      city: input.city,
      date: input.date,
      steps: plan.steps,
      total: plan.total,
      people: 2,
      createdAt: new Date().toISOString(),
    });
    toast("Kept in My Trips", { label: "See it", run: () => router.push("/my-trips?tab=saved") });
  };
  return (
    <article aria-busy={busy} className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="h-lg text-teal">{plan.title}</h2>
          <p className="mt-1.5 text-lg">
            {input.date ? when : "Whenever you like"}, {city}
          </p>
        </div>
        <Doodle name="heart" crayon className="mt-1 h-12 w-14 shrink-0 text-sunset" />
      </header>
      <ol className="mt-6">
        {plan.steps.map((s, i) => (
          <li
            key={`${s.part}-${s.title}`}
            className="a-rise relative flex gap-4 pb-7 last:pb-2"
            style={{ "--delay": `${i * 0.12}s` } as React.CSSProperties}
          >
            {i < plan.steps.length - 1 && (
              <svg
                aria-hidden
                viewBox="0 0 40 100"
                preserveAspectRatio="none"
                className="absolute top-12 left-1 h-[calc(100%-3rem)] w-10"
              >
                <path
                  d="M20 2 C34 30 4 66 20 98"
                  fill="none"
                  stroke="#ff7248"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="0.1 10"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
            <span
              aria-hidden
              className="relative grid size-12 shrink-0 place-items-center rounded-full bg-sunset text-teal-deep"
            >
              <Doodle
                name={(["sparkle", "star", "heart"] as const)[i]}
                boil={false}
                draw={false}
                width={6}
                className="size-6"
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="num text-ink-soft">
                <strong className="text-ink">{s.time}</strong> {PART[s.part].toLowerCase()}
              </p>
              <h3 className="text-xl/snug font-bold">{s.title}</h3>
              <p className="hand text-lg/snug text-ink-soft">
                {s.note}
                {s.area && `, in ${s.area}`}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => swap(s.part)}
                className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-teal underline decoration-ocean decoration-2 underline-offset-4 hover:decoration-sunset"
                aria-label={`Something else instead of ${s.title}`}
              >
                <RefreshCw size={16} strokeWidth={2.5} aria-hidden /> Something else
              </button>
            </div>
            <p className="num shrink-0 pt-6 font-bold">{s.cost ? money(s.cost) : "Free"}</p>
          </li>
        ))}
      </ol>
      <dl className="num border-t-2 border-dashed border-sunset/50 pt-3">
        <div className="flex justify-between">
          <dt>Getting around</dt>
          <dd className="font-semibold">{plan.travel ? money(plan.travel) : "Free"}</dd>
        </div>
        <div className="mt-1 flex justify-between text-xl font-bold text-teal">
          <dt>For two, about</dt>
          <dd>{money(plan.total)}</dd>
        </div>
      </dl>
      {plan.budget - plan.total >= 100 && (
        <p className="hand mt-1 text-lg/snug text-ink-soft">
          {money(plan.budget - plan.total)} left over. Flowers exist.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={save}>
          <Bookmark size={19} strokeWidth={2.4} aria-hidden /> Keep it
        </Button>
        <Button look="teal" onClick={() => void invite()}>
          <Send size={18} strokeWidth={2.4} aria-hidden /> Invite them
        </Button>
        <Button look="ghost" onClick={again} disabled={busy}>
          <Shuffle size={18} strokeWidth={2.4} aria-hidden /> Whole new idea
        </Button>
      </div>
      <p className="mt-5 text-sm text-ink-soft">Sample ideas with rough costs. Nothing is booked, so call ahead.</p>
    </article>
  );
}

export function DatePlanner() {
  const [params] = useUrlState(),
    [home, setHome] = useHomeCity(),
    diet = useAvara((s) => (s.privacy.personalise ? s.prefs.food : NO_DIET)),
    mounted = useMounted(),
    letter = useRef<HTMLDivElement>(null),
    day = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Partial<DatePlanInput>>({
    time: "evening",
    vibe: "romantic",
    transport: "auto",
    likes: [],
  });
  const [error, setError] = useState<string>(),
    [turn, setTurn] = useState({ start: 0, food: 0, end: 0 });
  const [state, setState] = useState<{
    status: "blank" | "busy" | "failed" | "done";
    plan?: DatePlan;
    input?: DatePlanInput;
  }>({ status: "blank" });
  const patch = (p: Partial<DatePlanInput>) => setForm((f) => ({ ...f, ...p }));
  const cityParam = params.get("city"),
    city = form.city ?? cities.find((c) => c.id === cityParam)?.id ?? home,
    budget = form.budget ?? Math.min(8000, Math.max(500, Number(params.get("budget")) || 2000)),
    food =
      form.food ??
      (diet.includes("Vegan")
        ? "vegan"
        : diet.includes("Vegetarian") || diet.includes("Jain")
          ? "vegetarian"
          : diet.includes("Seafood")
            ? "seafood"
            : "anything"),
    today = mounted ? isoDay(new Date()) : undefined;

  const plan = async (t: typeof turn, fresh = false) => {
    if (form.date && today && form.date < today) {
      setError("That day has already happened");
      day.current?.focus();
      return;
    }
    const input = { ...form, budget, city, food, turn: t } as DatePlanInput;
    setTurn(t);
    setState((s) => ({ ...s, status: "busy", plan: fresh ? undefined : s.plan }));
    try {
      const made = await api.planner.date(input);
      setState({ status: "done", plan: made, input });
    } catch {
      setState({ status: "failed" });
    }
  };
  // On a phone the letter is below the form, so bring it into view once there is something to read.
  const ready = state.status === "done" ? state.plan?.id : undefined;
  useEffect(() => {
    if (ready && window.matchMedia("(max-width: 63.99rem)").matches) letter.current?.scrollIntoView({ block: "start" });
  }, [ready]);

  return (
    <section className="on-dark grain relative isolate overflow-x-clip bg-teal pb-52 text-ivory lg:pb-72">
      <Scene className="pointer-events-none absolute inset-0 -z-[1] overflow-clip" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(46rem_30rem_at_78%_4rem,rgb(255_114_72/.32),transparent_70%),radial-gradient(60rem_24rem_at_50%_100%,rgb(255_214_90/.22),transparent_72%)]" />
        {STARS.map(([left, top, w, d]) => (
          <span
            key={left}
            className="loop a-twinkle absolute text-sun max-lg:hidden"
            style={{ left, top, width: w, "--delay": `${-d}s` } as React.CSSProperties}
          >
            <Doodle name="star" boil={false} draw={false} className="w-full" />
          </span>
        ))}
        <Art name="moon" sizes="200px" className="absolute top-24 right-[9%] hidden w-44 lg:block" />
        <Strip name="skyline" tile={1100} still className="bottom-0 h-44 lg:h-64" />
      </Scene>
      <div className="wrap relative pt-12 lg:pt-16">
        <div aria-hidden className="absolute top-12 left-[57%] hidden w-56 xl:block">
          <Print id="lanterns" alt="" tilt={-5} tape="sunset" sizes="224px" caption="Good light helps" />
        </div>
        <h1 className="h-xl max-w-[12ch] text-lime">Someone worth dressing up for?</h1>
        <p className="mt-3 max-w-xl text-lg">
          Give us a mood and a budget. You&rsquo;ll get an evening with a beginning, a middle and a reason not to go
          home yet.
        </p>

        <div className="mt-10 grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void plan({ start: 0, food: 0, end: 0 }, true);
            }}
            className="sheet grain on-light relative space-y-6 px-5 pt-7 pb-7 text-ink sm:px-8"
          >
            <Tape colour="sunset" className="-top-4 left-8 -rotate-6" />
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="font-semibold">
                Where
                <CitySelect
                  cities={cities}
                  value={city}
                  onChange={(e) => {
                    patch({ city: e.target.value });
                    setHome(e.target.value);
                  }}
                  className="mt-1.5 font-normal"
                />
              </label>
              <Field label="When" optional error={error}>
                {(p) => (
                  <input
                    {...p}
                    ref={day}
                    type="date"
                    className="field"
                    min={today}
                    value={form.date ?? ""}
                    onChange={(e) => {
                      patch({ date: e.target.value || undefined });
                      setError(undefined);
                    }}
                  />
                )}
              </Field>
            </div>
            <Choices legend="Starting" options={TIME} value={form.time} onChange={(time) => patch({ time })} />
            <Range
              label="Budget for both of you"
              min={500}
              max={8000}
              step={250}
              value={budget}
              onChange={(v) => patch({ budget: v })}
              format={money}
            />
            <Choices legend="Mood" options={VIBE} value={form.vibe} onChange={(vibe) => patch({ vibe })} />
            <Choices legend="Food" options={FOOD} value={food} onChange={(f) => patch({ food: f })} />
            <Choices
              legend="Things you both like"
              multiple
              options={LIKES}
              value={form.likes}
              onChange={(i) =>
                patch({ likes: form.likes!.includes(i) ? form.likes!.filter((x) => x !== i) : [...form.likes!, i] })
              }
            />
            <Choices
              legend="Getting around"
              options={GO}
              value={form.transport}
              onChange={(transport) => patch({ transport })}
            />
            <Button type="submit" className="w-full" disabled={state.status === "busy"}>
              {state.plan ? "Plan it again" : "Plan the evening"}
            </Button>
          </form>

          <div
            ref={letter}
            aria-live="polite"
            className="on-light relative scroll-mt-28 bg-[#ffeadd] px-5 pt-8 pb-8 text-ink shadow-[0_24px_40px_-20px_rgb(0_0_0/.7)] sm:px-9 lg:sticky lg:top-28 lg:rotate-[0.6deg]"
            style={{ borderRadius: "5px 9px 6px 11px" }}
          >
            <Tape colour="lime" className="-top-4 right-10 rotate-6" />
            {state.status === "failed" ? (
              <Failure what="an evening" retry={() => void plan(turn)} />
            ) : state.plan && state.input ? (
              <Letter
                plan={state.plan}
                input={state.input}
                busy={state.status === "busy"}
                swap={(p) => void plan({ ...turn, [p]: turn[p] + 1 })}
                again={() => void plan({ start: turn.start + 1, food: turn.food + 1, end: turn.end + 1 })}
              />
            ) : state.status === "busy" ? (
              <Waiting city={cityById(city).name} />
            ) : (
              <Blank />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
