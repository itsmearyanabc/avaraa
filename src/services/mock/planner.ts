import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { computeBudget, legTo } from "@/lib/budget";
import { applyChatEdit } from "@/lib/planner/edit";
import { generateTrip, suggest } from "@/lib/planner/generate";
import { parsePrompt } from "@/lib/planner/parse";
import { languageOf, romanise, voice } from "@/lib/planner/voice";
import { rhythmOf } from "@/lib/travel-dna";
import type { PlannerEvent, PlanRequest } from "@/types";
import type { PlannerContext } from "../types";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function pause(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const stop = () => reject(new DOMException("Stopped", "AbortError"));
    if (signal?.aborted) return stop();
    const timer = setTimeout(resolve, reduced() ? Math.min(ms, 60) : ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        stop();
      },
      { once: true },
    );
  });
}

/** Stream a reply a few words at a time, the way a model would. */
async function* speak(text: string, signal?: AbortSignal): AsyncGenerator<PlannerEvent> {
  const words = text.match(/\S+\s*/g) ?? [];
  for (let i = 0; i < words.length; i += 3) {
    yield { type: "text", delta: words.slice(i, i + 3).join("") };
    await pause(42, signal);
  }
}

/** Rule-based stand-in for the Avara model. Streams the same events a real backend would. */
export async function* streamPlan(
  r: PlanRequest,
  ctx: PlannerContext,
  signal?: AbortSignal,
): AsyncGenerator<PlannerEvent> {
  const p = parsePrompt(r.prompt),
    text = romanise(r.prompt),
    say = voice(languageOf(r.prompt, ctx.language)),
    from = r.from ?? p.from ?? ctx.trip?.from ?? ctx.homeCity ?? "delhi";
  const name = (slug: string) => destinationBySlug(slug)!.name,
    spoken = (slug: string) => say.place(slug, name(slug));

  if (p.intent === "greeting") {
    yield* speak(say.hello, signal);
    yield { type: "chips", chips: ["Take me to the beach", "I need a break from everything", "Surprise me"] };
    yield { type: "done" };
    return;
  }

  if (/\b(compare|vs|versus)\b/i.test(text) && p.destinations.length > 1) {
    const slugs = p.destinations.slice(0, 3);
    yield { type: "status", text: "Putting them side by side..." };
    await pause(700, signal);
    yield* speak(say.compare(say.list(slugs.map(spoken))), signal);
    yield { type: "compare", slugs };
    yield { type: "chips", chips: slugs.map((s) => `Plan ${destinationBySlug(s)!.days[0]} days in ${name(s)}`) };
    yield { type: "done" };
    return;
  }

  const fresh =
    !!r.destination ||
    (p.destinations.length > 0 &&
      /\b(plan|trip|days?|din|jaana|jana|go to|take me)\b/i.test(text) &&
      !/(swap|replace|change|instead|badal|add|include)/i.test(text));
  if (ctx.trip && !fresh) {
    const e = applyChatEdit(ctx.trip, r.prompt, say);
    if (e) {
      yield { type: "status", text: "Reworking your plan..." };
      await pause(650, signal);
      if (e.trip !== ctx.trip) yield { type: "trip", trip: e.trip };
      yield* speak(e.reply, signal);
      yield { type: "done" };
      return;
    }
  }

  if (p.intent === "date" && !r.destination) {
    yield* speak(say.date(p.budget), signal);
    yield { type: "chips", chips: ["Open the date planner"] };
    yield { type: "done" };
    return;
  }
  if (p.intent === "nearby" && !r.destination) {
    yield* speak(say.nearby, signal);
    yield { type: "chips", chips: ["Show me what's nearby"] };
    yield { type: "done" };
    return;
  }

  const budget = r.budget ?? p.budget,
    travellers = r.travellers ?? p.travellers ?? 1,
    days = r.days ?? p.days,
    moods = r.moods?.length ? r.moods : (p.moods ?? []);
  const type = r.type ?? p.type ?? (travellers === 1 ? "solo" : travellers === 2 ? "couple" : "friends"),
    surprise = type === "surprise" || /surprise|kahin bhi|anywhere/i.test(text);
  const taste = ctx.taste,
    rhythm = taste && rhythmOf(taste.dna),
    lean = taste && { moods: taste.moods, crowd: taste.dna.crowd, usual: taste.tripBudget };
  let stops = r.destination ? [r.destination, ...p.destinations.filter((d) => d !== r.destination)] : p.destinations;

  yield {
    type: "status",
    text: stops.length ? `Unfolding the map of ${name(stops[0])}...` : "Finding your kind of places...",
  };
  await pause(850, signal);
  if (!stops.length) {
    const found = suggest({ moods, days, budget, from, travellers, lean, rhythm }, surprise ? 6 : 3);
    if (surprise) stops = [found[Math.floor(Math.random() * found.length)].slug];
    else {
      yield { type: "status", text: "Checking the distances..." };
      await pause(650, signal);
      yield* speak(say.options(moods.includes("peace"), budget, days), signal);
      yield {
        type: "options",
        options: found.map(({ slug, reason, estimate }) => ({ slug, reason, estimate })),
        brief: { from, budget, days, travellers, moods, type, startDate: r.startDate },
      };
      yield { type: "done" };
      return;
    }
  }

  yield { type: "status", text: "Checking the distances..." };
  await pause(700, signal);
  yield { type: "status", text: "Making room for a little adventure..." };
  await pause(700, signal);
  // With a budget, the generator picks the nicest stays that fit. Without one, use the comfort level from Travel DNA.
  const trip = generateTrip({
    destinations: stops,
    days,
    from,
    budget,
    travellers,
    type: type === "surprise" ? "solo" : type,
    moods,
    startDate: r.startDate,
    rhythm,
    tier: budget === undefined ? taste?.tier : undefined,
  });
  const b = computeBudget(trip),
    d = destinationBySlug(stops[0])!,
    month = r.startDate ? Number(r.startDate.slice(5, 7)) : new Date().getMonth() + 1;
  yield { type: "trip", trip };

  // Over budget: say what is costing the money, and offer somewhere similar that does fit.
  const over = (b.left ?? 0) < 0,
    fare = b.lines.find((l) => l.key === "travel")!.amount,
    flying = legTo(from, stops[0]).mode === "Flight" && fare > b.total * 0.4;
  const alternative = over
    ? (suggest(
        { moods: d.moods.slice(0, 2), days: trip.days.length, budget, from, travellers, exclude: stops, lean, rhythm },
        6,
      ).find((s) => s.estimate <= budget!) ??
      suggest({ days: trip.days.length, budget, from, travellers, exclude: stops, lean, rhythm }, 6).find(
        (s) => s.estimate <= budget!,
      ))
    : undefined;
  yield* speak(
    [
      surprise ? say.surprise(spoken(d.slug)) : say.ready(trip.days.length, say.list(stops.map(spoken)), d.note),
      b.limit === undefined
        ? say.estimate(b.total, travellers)
        : over
          ? say.over(b.total, -b.left!)
          : say.under(b.total, b.left!, b.limit),
      b.limit === undefined && taste?.tripBudget ? say.usual(b.perPerson <= taste.tripBudget, taste.tripBudget) : "",
      over && flying ? say.flights(say.place(from, cityById(from).name), fare) : "",
      over ? (alternative ? say.instead(spoken(alternative.slug), alternative.estimate) : say.fewer) : "",
      d.bestMonths.includes(month) ? "" : say.season(d.bestTime),
      over ? "" : say.change,
    ]
      .filter(Boolean)
      .join(" "),
    signal,
  );
  yield {
    type: "chips",
    chips: over
      ? [
          alternative ? `Swap ${d.name} for ${name(alternative.slug)}` : "Make it cheaper",
          "Take a day off",
          "Make it slower",
        ]
      : ["Add a day", "Make it slower", d.moods.includes("food") ? "More food" : "More adventure"],
  };
  yield { type: "done" };
}
