"use client";
import { useCallback, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { StayCard } from "@/components/discovery/stay-card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DemoTag, Empty, Failure } from "@/components/ui/feedback";
import { FilterSelect } from "@/components/ui/filter-select";
import { SwitchRow } from "@/components/ui/form";
import { destinationBySlug, destinations } from "@/data/destinations";
import { stays } from "@/data/stays";
import { useSettled, useTypedEarly } from "@/hooks";
import { useStays } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, isSample, plural } from "@/lib/format";
import { asset } from "@/lib/site";
import type { StayQuery } from "@/services";
import type { Stay } from "@/types";

const KINDS: Stay["kind"][] = ["Homestay", "Hostel", "Boutique hotel", "Heritage stay", "Camp", "Resort"];
const PLACES = [
  ["", "Anywhere"],
  ...destinations.filter((d) => stays.some((s) => s.destination === d.slug)).map((d) => [d.slug, d.name] as const),
] as const;
const PRICES = [
  ["", "Any price"],
  ["1500", "Under ₹1,500 a night"],
  ["3000", "Under ₹3,000 a night"],
  ["5000", "Under ₹5,000 a night"],
] as const;
const SORTS = [
  ["", "Our order"],
  ["price-low", "Cheapest first"],
  ["price-high", "Fanciest first"],
] as const;

function StayGrid({ list, busy }: { list: Stay[]; busy?: boolean }) {
  return (
    <ul className={cx("grid gap-x-7 gap-y-9 transition-opacity sm:grid-cols-2 lg:grid-cols-3", busy && "opacity-60")}>
      {list.map((s) => (
        <li key={s.slug}>
          <StayCard stay={s} heading="h2" className="h-full" />
        </li>
      ))}
    </ul>
  );
}

export function StaysView({ initial }: { initial: Stay[] }) {
  const [params, set] = useUrlState(),
    [sheet, setSheet] = useState(false),
    box = useRef<HTMLInputElement>(null);
  const q = params.get("q") ?? "",
    place = params.get("place") ?? "",
    price = params.get("price") ?? "",
    sort = params.get("sort") ?? "",
    verified = params.get("verified") === "1",
    kinds = (params.get("kind")?.split(",") ?? []).filter((k): k is Stay["kind"] => KINDS.includes(k as Stay["kind"]));
  const settled = useSettled(q);
  const {
    data = [],
    isError,
    isPending,
    isPlaceholderData,
    refetch,
  } = useStays(
    {
      q: settled,
      destination: place || undefined,
      maxPrice: Number(price) || undefined,
      kinds,
      verifiedOnly: verified || undefined,
      sort: (sort || undefined) as StayQuery["sort"],
    },
    initial,
  );
  const extra = [place, price, verified].filter(Boolean).length,
    any = extra > 0 || !!q || kinds.length > 0;
  useTypedEarly(
    box,
    useCallback((text: string) => set({ q: text }), [set]),
  );
  const clear = () => set({ q: null, place: null, price: null, kind: null, verified: null });
  const selects = (
    <>
      <FilterSelect label="Place" value={place} options={PLACES} onChange={(v) => set({ place: v })} />
      <FilterSelect label="Price a night" value={price} options={PRICES} onChange={(v) => set({ price: v })} />
    </>
  );

  return (
    <>
      <div className="wrap relative z-20 -mt-7">
        <form
          role="search"
          action={asset("/stays")}
          onSubmit={(e) => e.preventDefault()}
          className="sheet relative flex max-w-2xl items-center gap-2 py-1.5 pr-1.5 pl-4"
        >
          <Search size={21} strokeWidth={2.4} aria-hidden className="shrink-0 text-teal" />
          <label htmlFor="stay-q" className="sr-only">
            Search stays
          </label>
          <input
            ref={box}
            id="stay-q"
            name="q"
            type="search"
            data-inset
            value={q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Goa, fireplace, hammocks..."
            autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[#5d716e] [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => set({ q: null })}>
              <X size={20} strokeWidth={2.4} />
            </button>
          )}
          <button type="button" className="btn-ghost lg:hidden" onClick={() => setSheet(true)}>
            <SlidersHorizontal size={19} strokeWidth={2.4} aria-hidden /> Filters
            {extra > 0 && (
              <span className="num grid size-6 place-items-center rounded-full bg-lime text-sm font-bold">{extra}</span>
            )}
          </button>
        </form>
      </div>
      <div className="wrap pt-7 pb-24 lg:pb-32">
        <div
          role="group"
          aria-label="Kind of stay"
          className="-mx-[clamp(1.125rem,4vw,3rem)] flex gap-2 overflow-x-auto px-[clamp(1.125rem,4vw,3rem)] py-1.5 scrollbar-none lg:flex-wrap"
        >
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className="slip shrink-0"
              aria-pressed={kinds.includes(k)}
              onClick={() =>
                set({ kind: (kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k]).join(",") })
              }
            >
              {k}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="hidden flex-wrap items-center gap-2.5 lg:flex">
            {selects}
            <button
              type="button"
              className="slip min-h-12"
              aria-pressed={verified}
              onClick={() => set({ verified: verified ? null : "1" })}
            >
              Verified only
            </button>
          </div>
          <FilterSelect label="Sort" value={sort} options={SORTS} onChange={(v) => set({ sort: v })} />
        </div>
        <div className="mt-7 mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="text-lg" aria-live="polite">
            <strong className="num">{plural(data.length, "stay")}</strong>
            {place && destinationBySlug(place) && <> in {destinationBySlug(place)!.name}</>}
            {q && <> matching &ldquo;{q}&rdquo;</>}
            {any && (
              <button type="button" onClick={clear} className="link ml-3 min-h-8 font-semibold text-teal">
                Clear all
              </button>
            )}
          </p>
          {data.some(isSample) && <DemoTag>Made-up listings that show how stays will work</DemoTag>}
        </div>
        {isError ? (
          <Failure retry={() => refetch()} what="stays" />
        ) : !data.length && !isPending ? (
          <Empty art="tent" title="No room at any inn" action={<Button onClick={clear}>Clear filters</Button>}>
            Nothing matches all of that. Try a higher price or another place.
          </Empty>
        ) : (
          <StayGrid list={data} busy={(isPlaceholderData || settled !== q) && any} />
        )}
      </div>
      <Dialog open={sheet} onClose={() => setSheet(false)} title="Narrow it down" side="bottom">
        <div className="grid gap-4">
          {selects}
          <div className="border-y border-dashed border-line">
            <SwitchRow
              label="Verified only"
              hint="Passed every check (demo records)"
              checked={verified}
              onChange={(v) => set({ verified: v && "1" })}
            />
          </div>
          <div className="flex gap-3">
            <Button className="flex-1" onClick={() => setSheet(false)}>
              Show {plural(data.length, "stay")}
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
