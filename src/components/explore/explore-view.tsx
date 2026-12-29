"use client";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import { Art, type ArtName } from "@/components/brand/art";
import { DestinationCard } from "@/components/discovery/destination-card";
import { IndiaMap } from "@/components/discovery/india-map";
import { PlaceRow } from "@/components/discovery/place-row";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty, Failure } from "@/components/ui/feedback";
import { Choices, SwitchRow } from "@/components/ui/form";
import { moods, moodById } from "@/data/moods";
import { useSettled, useTypedEarly } from "@/hooks";
import { useDestinations } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, listOf, plural } from "@/lib/format";
import { asset } from "@/lib/site";
import type { DestinationQuery } from "@/services";
import { useAvara } from "@/store";
import type { Destination, Mood } from "@/types";

const BUDGETS = [
  ["", "Any budget"],
  ["4000", "Under ₹4,000"],
  ["7000", "Under ₹7,000"],
  ["12000", "Under ₹12,000"],
] as const;
const LENGTHS = [
  ["", "Any length"],
  ["short", "2 days is plenty"],
  ["medium", "3 to 4 days"],
  ["long", "5 days or more"],
] as const;
const SORTS = [
  ["", "In season first"],
  ["budget", "Cheapest first"],
  ["duration", "Shortest first"],
  ["name", "A to Z"],
] as const;
const TILT = [-1.2, 1.4, -1, 1.8, -1.6, 0.9, 1.5, -1.9],
  TAPE = ["lime", undefined, "sunset", "ocean", undefined, "sun", undefined, "lime"] as const;

function DestinationGrid({ list, busy }: { list: Destination[]; busy?: boolean }) {
  return (
    <ul
      className={cx(
        "grid gap-x-8 gap-y-12 pt-3 transition-opacity sm:grid-cols-2 lg:grid-cols-3",
        busy && "opacity-60",
      )}
    >
      {list.map((d, i) => {
        const wide = i % 8 === 0 && list.length > 3;
        return (
          <li key={d.slug} className={wide ? "lg:col-span-2" : undefined}>
            <DestinationCard
              d={d}
              heading="h2"
              look={wide ? "postcard" : "print"}
              tilt={wide ? TILT[i % 8] * 0.5 : TILT[i % 8]}
              tape={TAPE[i % 8]}
              sizes={wide ? "(min-width:1024px) 480px, 92vw" : "(min-width:1024px) 380px, (min-width:640px) 46vw, 92vw"}
              preload={i === 0}
              className={wide ? "h-full" : undefined}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function ExploreView({ initial }: { initial: Destination[] }) {
  const [params, set] = useUrlState(),
    [sheet, setSheet] = useState(false),
    [pin, setPin] = useState<string | null>(null),
    saved = useAvara((s) => s.saved),
    card = useRef<HTMLDivElement>(null),
    box = useRef<HTMLInputElement>(null);
  const active = (params.get("mood")?.split(",") ?? []).filter((m): m is Mood => moods.some((x) => x.id === m));
  const q = params.get("q") ?? "",
    budget = params.get("budget") ?? "",
    days = params.get("days") ?? "",
    sort = params.get("sort") ?? "",
    verified = params.get("verified") === "1",
    onlySaved = params.get("saved") === "1",
    map = params.get("view") === "map";
  const settled = useSettled(q);
  const query: DestinationQuery = {
    q: settled,
    moods: active,
    maxBudget: Number(budget) || undefined,
    days: (days || undefined) as DestinationQuery["days"],
    sort: (sort || undefined) as DestinationQuery["sort"],
    verifiedOnly: verified || undefined,
  };
  const { data = [], isError, refetch, isPlaceholderData, isPending } = useDestinations(query, initial),
    looking = isPlaceholderData || settled !== q;
  useTypedEarly(
    box,
    useCallback((text: string) => set({ q: text }), [set]),
  );
  const list = onlySaved ? data.filter((d) => saved.some((s) => s.key === `destination:${d.slug}`)) : data;
  const extra = [budget, days, verified, onlySaved].filter(Boolean).length,
    any = extra > 0 || active.length > 0 || !!q;
  const clear = () => set({ q: null, mood: null, budget: null, days: null, verified: null, saved: null });
  const toggleMood = (m: Mood) =>
    set({ mood: (active.includes(m) ? active.filter((x) => x !== m) : [...active, m]).join(",") });
  const picked = list.find((d) => d.slug === pin) ?? null;
  const select = (label: string, key: string, value: string, options: readonly (readonly [string, string])[]) => (
    <label className="relative min-w-0">
      <span className="sr-only">{label}</span>
      <select
        className={cx(
          "field w-auto max-w-full text-ellipsis font-semibold",
          value && "bg-lime! shadow-[inset_0_0_0_2px_var(--color-teal)]!",
        )}
        value={value}
        onChange={(e) => set({ [key]: e.target.value })}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      {/* Search sits half on the header, half on the sheet */}
      <div className="wrap relative z-20 -mt-7">
        <form
          role="search"
          action={asset("/explore")}
          onSubmit={(e) => e.preventDefault()}
          className="sheet relative flex max-w-2xl items-center gap-2 py-1.5 pr-1.5 pl-4"
        >
          <Search size={21} strokeWidth={2.4} aria-hidden className="shrink-0 text-teal" />
          <label htmlFor="explore-q" className="sr-only">
            Search places
          </label>
          <input
            ref={box}
            id="explore-q"
            name="q"
            type="search"
            data-inset
            value={q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Goa, waterfalls, coffee..."
            autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[#5d716e] [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => set({ q: null })}>
              <X size={20} strokeWidth={2.4} />
            </button>
          )}
          <button type="button" className="btn-ghost relative lg:hidden" onClick={() => setSheet(true)}>
            <SlidersHorizontal size={19} strokeWidth={2.4} aria-hidden /> Filters
            {extra > 0 && (
              <span className="num grid size-6 place-items-center rounded-full bg-lime text-sm font-bold">{extra}</span>
            )}
          </button>
        </form>
      </div>

      <div className="wrap pt-7 pb-24 lg:pb-32">
        <fieldset className="-mx-[clamp(1.125rem,4vw,3rem)] min-w-0">
          <legend className="sr-only">Mood</legend>
          <div className="flex gap-2 overflow-x-auto px-[clamp(1.125rem,4vw,3rem)] py-1.5 scrollbar-none lg:flex-wrap">
            {moods.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={active.includes(m.id)}
                onClick={() => toggleMood(m.id)}
                className="slip shrink-0 gap-1.5 pr-3 pl-1.5"
              >
                <Art name={m.art as ArtName} sizes="40px" className="h-7 w-8 object-contain" />
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="hidden flex-wrap items-center gap-2.5 lg:flex">
            {select("Budget per person, before travel", "budget", budget, BUDGETS)}
            {select("Trip length", "days", days, LENGTHS)}
            <button
              type="button"
              className="slip min-h-12"
              aria-pressed={verified}
              onClick={() => set({ verified: verified ? null : "1" })}
            >
              Has verified stays
            </button>
            <button
              type="button"
              className="slip min-h-12"
              aria-pressed={onlySaved}
              onClick={() => set({ saved: onlySaved ? null : "1" })}
            >
              Saved by me
            </button>
          </div>
          <div className="flex w-full items-center justify-between gap-2.5 lg:w-auto">
            {select("Sort", "sort", sort, SORTS)}
            <div role="group" aria-label="View" className="flex shrink-0">
              {(
                [
                  ["", "Grid", LayoutGrid],
                  ["map", "Map", MapIcon],
                ] as const
              ).map(([v, l, I]) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={map === (v === "map")}
                  onClick={() => set({ view: v }, "push")}
                  className="slip min-h-12 first:rounded-r-none last:-ml-px last:rounded-l-none max-xs:px-3"
                >
                  <I size={18} strokeWidth={2.4} aria-hidden />
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1" aria-live="polite">
          <p className="text-lg">
            {looking && any ? (
              <strong>Looking around...</strong>
            ) : (
              <strong className="num">{plural(list.length, "place")}</strong>
            )}
            {active.length > 0 && <> for {listOf(active.map((m) => moodById(m).noun))}</>}
            {q && <> matching &ldquo;{q}&rdquo;</>}
            {any && (
              <button type="button" onClick={clear} className="link ml-3 min-h-8 font-semibold text-teal">
                Clear all
              </button>
            )}
          </p>
          {active.includes("date") ? (
            <Link href="/date-night" className="link font-semibold text-teal">
              Just an evening? Open the date planner
            </Link>
          ) : active.includes("party") ? (
            <Link href="/events" className="link font-semibold text-teal">
              See gigs and club nights too
            </Link>
          ) : null}
        </div>

        {isError ? (
          <Failure retry={() => refetch()} what="places" />
        ) : !list.length && !isPending ? (
          onlySaved && !saved.some((s) => s.kind === "destination") ? (
            <Empty
              art="suitcase"
              title="Nothing packed yet"
              action={<Button onClick={() => set({ saved: null })}>See every place</Button>}
            >
              Tap the bookmark on any place and it will wait for you here.
            </Empty>
          ) : (
            <Empty
              art="compass"
              title="Even our compass shrugged"
              action={
                <>
                  <Button onClick={clear}>Clear filters</Button>
                  {q && (
                    <ButtonLink look="paper" href={`/plan?q=${encodeURIComponent(q)}`}>
                      Ask Avara instead
                    </ButtonLink>
                  )}
                </>
              }
            >
              No place matches all of that. Loosen the budget or drop a mood.
            </Empty>
          )
        ) : map ? (
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div
                className="grain relative overflow-hidden bg-[#a9e4e4] p-4 sm:p-6"
                style={{ borderRadius: "6px 11px 7px 12px" }}
              >
                <IndiaMap
                  title={`Map of India showing ${plural(list.length, "place")}`}
                  pins={list.map((d) => ({ id: d.slug, label: d.name, coords: d.coords }))}
                  active={pin}
                  onSelect={(id) => {
                    setPin(id);
                    requestAnimationFrame(() => card.current?.scrollIntoView({ block: "nearest" }));
                  }}
                  className="mx-auto max-w-[33rem] lg:max-w-none"
                />
              </div>
              {picked && (
                <div ref={card} className="sheet relative mx-3 -mt-10 scroll-mb-6 px-4 lg:hidden">
                  <PlaceRow heading="h2" d={picked} />
                </div>
              )}
            </div>
            <ul className="divide-y divide-dashed divide-line">
              {list.map((d) => (
                <li key={d.slug}>
                  <PlaceRow heading="h2" d={d} active={pin === d.slug} onFocus={() => setPin(d.slug)} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-6">
            <DestinationGrid list={list} busy={looking && any} />
          </div>
        )}
      </div>

      <Dialog open={sheet} onClose={() => setSheet(false)} title="Narrow it down" side="bottom">
        <div className="space-y-6">
          <Choices
            legend="Budget per person, before travel"
            options={BUDGETS.map(([id, label]) => ({ id, label }))}
            value={budget as (typeof BUDGETS)[number][0]}
            onChange={(v) => set({ budget: v })}
          />
          <Choices
            legend="Trip length"
            options={LENGTHS.map(([id, label]) => ({ id, label }))}
            value={days as (typeof LENGTHS)[number][0]}
            onChange={(v) => set({ days: v })}
          />
          <div className="divide-y divide-dashed divide-line border-y border-dashed border-line">
            <SwitchRow
              label="Has verified stays"
              hint="At least one stay there has passed every check (demo records)"
              checked={verified}
              onChange={(v) => set({ verified: v && "1" })}
            />
            <SwitchRow label="Saved by me" checked={onlySaved} onChange={(v) => set({ saved: v && "1" })} />
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setSheet(false)} className="flex-1">
              Show {plural(list.length, "place")}
            </Button>
            <Button look="ghost" onClick={clear}>
              Clear
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
