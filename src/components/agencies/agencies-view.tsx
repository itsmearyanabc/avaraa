"use client";
import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Photo } from "@/components/brand/print";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DemoTag, Empty, Failure, Skeletons, Verified } from "@/components/ui/feedback";
import { FilterSelect } from "@/components/ui/filter-select";
import { agencies as ALL } from "@/data/agencies";
import { cities, cityById } from "@/data/cities";
import { destinationBySlug, destinations } from "@/data/destinations";
import { useAgencies } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, dayLabel, isSample, listOf, money, parseDay, plural } from "@/lib/format";
import { useAvara } from "@/store";
import type { Agency, QuoteRequest } from "@/types";
import { QuoteDialog } from "./quote-form";
import { QuoteTable } from "./quote-table";

const FOR = [
  ["", "Going anywhere"],
  ...destinations
    .filter((d) => ALL.some((a) => a.serves.includes(d.slug)))
    .map((d) => [d.slug, `Going to ${d.name}`] as const),
] as const;
const BASE = [
  ["", "Based anywhere"],
  ...cities.filter((c) => ALL.some((a) => a.base === c.id)).map((c) => [c.id, `Based in ${c.name}`] as const),
] as const;
const MOST = 4;

function AgencyRow({ a, picked, onPick, full }: { a: Agency; picked: boolean; onPick: () => void; full: boolean }) {
  const from = Math.min(...a.packages.map((p) => p.perPerson));
  return (
    <article
      className={cx(
        "sheet group relative grid transition-shadow sm:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]",
        picked && "shadow-[0_0_0_3px_var(--color-teal),0_0_0_7px_var(--color-lime)]!",
      )}
    >
      <div className="photo-img aspect-[16/9] sm:aspect-auto sm:min-h-60">
        <Photo id={a.photo} alt="" sizes="(min-width:640px) 304px, 92vw" />
      </div>
      <div className="flex flex-col px-5 pt-5 pb-5 sm:px-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5">
          <h2 className="h-md text-teal">
            <Link href={`/agencies/${a.slug}`} className="after:absolute after:inset-0 after:content-['']">
              {a.name}
            </Link>
          </h2>
          <Verified record={a.verification} />
        </div>
        <p className="text-ink-soft">
          {cityById(a.base).name}, since {a.since}
        </p>
        <p className="mt-2.5 text-lg/snug">{a.about}</p>
        <p className="mt-2.5">
          <strong>Good at</strong> {listOf(a.specialities.map((s) => s[0].toLowerCase() + s.slice(1)))}.
        </p>
        <p>
          <strong>Goes to</strong> {listOf(a.serves.map((s) => destinationBySlug(s)!.name))}.
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 gap-y-3 pt-5">
          <p className="num">
            <span className="text-ink-soft">Packages from</span> <strong className="text-lg">{money(from)}</strong>{" "}
            <span className="text-ink-soft">each</span>
          </p>
          <label className={cx("slip relative z-10 cursor-pointer", full && !picked && "opacity-50")}>
            <input type="checkbox" className="sr-only" checked={picked} disabled={full && !picked} onChange={onPick} />
            {picked ? "Picked to ask" : "Pick to ask"}
          </label>
        </div>
      </div>
    </article>
  );
}

/** A saved request, with sample quotations to compare. */
export function RequestCard({ request: r, heading: H = "h3" }: { request: QuoteRequest; heading?: "h2" | "h3" }) {
  const [open, setOpen] = useState(false),
    drop = useAvara((s) => s.dropQuote),
    add = useAvara((s) => s.addQuote),
    toast = useAvara((s) => s.toast),
    d = destinationBySlug(r.destination)!;
  return (
    <article className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="photo-img size-20 shrink-0 shadow-[0_0_0_4px_var(--color-paper),0_6px_12px_-4px_rgb(6_38_40/.5)]">
        <Photo id={d.photos[0]} alt="" sizes="80px" />
      </div>
      <div className="min-w-[15rem] flex-1">
        <H className="text-lg font-bold">
          {plural(r.days, "day")} in {d.name}, for {r.travellers}
        </H>
        <p className="text-ink-soft">
          From {dayLabel(parseDay(r.startDate))}, around {money(r.budget)}.{" "}
          {listOf(r.agencySlugs.map((s) => ALL.find((a) => a.slug === s)?.name ?? "An agency"))}
        </p>
        <p className="font-semibold text-sunset-deep">
          {r.status === "sent" ? "Sent, waiting for replies" : "Saved here, not sent"}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button small look="paper" onClick={() => setOpen(true)}>
          Compare samples
        </Button>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Delete the request for ${d.name}`}
          onClick={() => {
            drop(r.id);
            toast("Request deleted", { label: "Undo", run: () => add(r) });
          }}
        >
          <Trash2 size={19} strokeWidth={2.2} />
        </button>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`${plural(r.days, "day")} in ${d.name}`}
        className="w-[min(52rem,calc(100vw-1.5rem))]!"
      >
        <QuoteTable request={r} />
      </Dialog>
    </article>
  );
}

export function AgenciesView({ initial }: { initial: Agency[] }) {
  const [params, set] = useUrlState(),
    going = FOR.find(([s]) => s === params.get("for"))?.[0] ?? "",
    base = BASE.find(([s]) => s === params.get("base"))?.[0] ?? "",
    verified = params.get("verified") === "1";
  const { data, isError, refetch } = useAgencies(going || undefined, initial),
    quotes = useAvara((s) => s.quotes),
    [picked, setPicked] = useState<string[]>([]),
    [asking, setAsking] = useState(false);
  const list = data?.filter((a) => (!base || a.base === base) && (!verified || a.verification.status === "verified")),
    clear = () => set({ for: null, base: null, verified: null });
  // Only agencies that share a destination can answer the same request.
  const shared = picked.length
    ? ALL.find((a) => a.slug === picked[0])!.serves.filter((s) =>
        picked.every((p) => ALL.find((a) => a.slug === p)!.serves.includes(s)),
      )
    : [];
  const names = picked.map((p) => ALL.find((a) => a.slug === p)!.name);
  return (
    <div className="wrap pt-10 pb-24 lg:pt-12 lg:pb-32">
      {quotes.length > 0 && (
        <section aria-labelledby="asked" className="mb-14">
          <h2 id="asked" className="h-lg text-teal">
            What you&rsquo;ve asked for
          </h2>
          <ul className="mt-2 divide-y divide-dashed divide-[#c9b988]">
            {quotes.map((r) => (
              <li key={r.id}>
                <RequestCard request={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <FilterSelect
          label="Destination"
          value={going}
          options={FOR}
          onChange={(v) => {
            set({ for: v });
            setPicked([]);
          }}
        />
        <FilterSelect label="Based in" value={base} options={BASE} onChange={(v) => set({ base: v })} />
        <button
          type="button"
          className="slip min-h-12"
          aria-pressed={verified}
          onClick={() => set({ verified: verified ? null : "1" })}
        >
          Verified only
        </button>
      </div>
      <div className="mt-6 mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-lg" aria-live="polite">
          {list && <strong className="num">{plural(list.length, "agency", "agencies")}</strong>}
          {(going || base || verified) && (
            <button type="button" onClick={clear} className="link ml-3 min-h-8 font-semibold text-teal">
              Clear all
            </button>
          )}
        </p>
        {list?.some(isSample) && <DemoTag>Invented agencies that show how asking works</DemoTag>}
      </div>

      {isError ? (
        <Failure retry={() => refetch()} what="agencies" />
      ) : !list ? (
        <Skeletons n={3} className="space-y-7" item="h-60" />
      ) : list.length ? (
        <ul className="space-y-7">
          {list.map((a) => (
            <li key={a.slug}>
              <AgencyRow
                a={a}
                picked={picked.includes(a.slug)}
                full={picked.length >= MOST}
                onPick={() => setPicked((p) => (p.includes(a.slug) ? p.filter((x) => x !== a.slug) : [...p, a.slug]))}
              />
            </li>
          ))}
        </ul>
      ) : (
        <Empty art="road" title="Nobody covers that yet" action={<Button onClick={clear}>Show every agency</Button>}>
          Try another starting city, or let Avara plan it and book things yourself.
        </Empty>
      )}

      {picked.length > 0 && (
        <div
          role="region"
          aria-label="Agencies you've picked"
          className="on-dark grain a-rise sticky bottom-4 z-30 mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-teal px-5 py-3 text-ivory shadow-2xl sm:px-7"
          style={{ borderRadius: "9px 14px 8px 15px" }}
        >
          <p aria-live="polite">
            {shared.length ? (
              <>
                <strong>{listOf(names)}</strong>{" "}
                {picked.length > 1
                  ? `both cover ${listOf(shared.slice(0, 2).map((s) => destinationBySlug(s)!.name))}`.replace(
                      "both",
                      picked.length > 2 ? "all" : "both",
                    )
                  : "picked. Add another to compare"}
              </>
            ) : (
              <>{listOf(names)} don&rsquo;t cover the same place. Drop one to ask together.</>
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button small disabled={!shared.length} onClick={() => setAsking(true)}>
              Ask for {picked.length > 1 ? "quotations" : "a quotation"}
            </Button>
            <Button small look="ghost" onClick={() => setPicked([])}>
              Clear
            </Button>
          </div>
        </div>
      )}
      <QuoteDialog
        open={asking}
        onClose={() => {
          setAsking(false);
          setPicked([]);
        }}
        seed={{ agencies: picked, destination: going && shared.includes(going) ? going : shared[0] }}
      />
    </div>
  );
}
