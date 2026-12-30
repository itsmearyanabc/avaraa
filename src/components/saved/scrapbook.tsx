"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { SyncNote, Unreachable } from "@/components/account/sync-note";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty, Skeletons } from "@/components/ui/feedback";
import { Field } from "@/components/ui/form";
import { destinationBySlug } from "@/data/destinations";
import { useArrival } from "@/hooks/use-account";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, listOf, plural } from "@/lib/format";
import { useAvara } from "@/store";
import type { SavedItem, SavedKind } from "@/types";
import { Piece } from "./pieces";

const KINDS: [SavedKind, string][] = [
  ["destination", "Places"],
  ["stay", "Stays"],
  ["food", "Food"],
  ["experience", "Things to do"],
  ["event", "Events"],
  ["inspiration", "Photos"],
];
const TILT = [-1.4, 1.1, -0.8, 1.6, -1.9, 0.7],
  TAPE = ["lime", "sunset", undefined, "ocean", "sun", undefined] as const;
/** Divider tabs down the side of the book. Each collection keeps its colour while it exists. */
const TAB = ["bg-sun", "bg-ocean", "bg-[#ff9d80]", "bg-lime", "bg-sky"];

function NewCollection({ open, onClose, onMade }: { open: boolean; onClose: () => void; onMade: (n: string) => void }) {
  const names = useAvara((s) => s.collections),
    add = useAvara((s) => s.addCollection),
    [name, setName] = useState(""),
    [error, setError] = useState<string>();
  const close = () => {
    setName("");
    setError(undefined);
    onClose();
  };
  const save = () => {
    const n = name.trim();
    if (!n) return setError("Give it a name");
    if (names.some((c) => c.toLowerCase() === n.toLowerCase())) return setError("You already have one called that");
    add(n);
    onMade(n);
    close();
  };
  return (
    <Dialog open={open} onClose={close} title="New collection">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Name" error={error} hint="Something like Monsoon, or After appraisal">
          {(p) => (
            <input
              {...p}
              className="field"
              maxLength={32}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(undefined);
              }}
              autoComplete="off"
            />
          )}
        </Field>
        <Button type="submit" className="mt-5">
          Make it
        </Button>
      </form>
    </Dialog>
  );
}

/** A collection with places in it can turn straight into a plan. */
function PlanThese({ list }: { list: SavedItem[] }) {
  const places = [...new Set(list.filter((s) => s.kind === "destination").map((s) => s.ref))]
    .map((r) => destinationBySlug(r))
    .filter((d) => !!d)
    .slice(0, 3);
  if (!places.length) return null;
  const days = places.reduce((n, d) => n + d.days[0], 0),
    names = listOf(places.map((d) => d.name));
  return (
    <ButtonLink
      small
      look="teal"
      href={`/plan?${new URLSearchParams({ q: `${days} days in ${names}`, days: String(days), ...(places.length === 1 ? { to: places[0].slug } : {}) })}`}
    >
      Plan {names}
    </ButtonLink>
  );
}

export function Scrapbook() {
  const [params, set, ready] = useUrlState(),
    hydrated = useAvara((s) => s.hydrated),
    saved = useAvara((s) => s.saved),
    collections = useAvara((s) => s.collections),
    drop = useAvara((s) => s.removeCollection),
    toast = useAvara((s) => s.toast),
    arrival = useArrival(),
    [making, setMaking] = useState(false);
  if (!hydrated || !ready || (!saved.length && arrival === "coming"))
    return (
      <div className="wrap pt-20 pb-28">
        <Skeletons className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3" item="h-72" />
      </div>
    );
  if (!saved.length && arrival === "failed") return <Unreachable what="your scrapbook" />;
  if (!saved.length)
    return (
      <div className="wrap pt-10 pb-28">
        <SyncNote />
        <Empty
          art="suitcase"
          title="Nothing stuck in yet"
          action={
            <>
              <ButtonLink href="/explore">Find a place</ButtonLink>
              <ButtonLink look="paper" href="/events">
                See what&rsquo;s on
              </ButtonLink>
            </>
          }
        >
          Tap the bookmark on any place, stay, dish or event. It lands on this page, taped in and ready to sort.
        </Empty>
      </div>
    );

  const asked = params.get("in"),
    current = asked && collections.includes(asked) ? asked : null,
    kind = KINDS.find(([k]) => k === params.get("kind"))?.[0] ?? null;
  const inside = current ? saved.filter((s) => s.collection === current) : saved,
    list = kind ? inside.filter((s) => s.kind === kind) : inside;
  const tab = (name: string | null, i: number) => {
    const on = current === name,
      n = name ? saved.filter((s) => s.collection === name).length : saved.length;
    return (
      <button
        key={name ?? "all"}
        type="button"
        aria-pressed={on}
        onClick={() => set({ in: name, kind: null }, "push")}
        className={cx(
          "flex min-h-12 shrink-0 items-center justify-between gap-4 px-4 font-semibold whitespace-nowrap text-teal transition-[translate,box-shadow] max-lg:rounded-t-[10px] lg:w-full lg:rounded-l-[10px]",
          name ? TAB[i % TAB.length] : "bg-paper",
          on
            ? "shadow-[inset_0_0_0_2.5px_var(--color-teal)] lg:-translate-x-2"
            : "opacity-85 hover:opacity-100 lg:hover:-translate-x-1",
        )}
      >
        <span className="max-w-44 truncate">{name ?? "Everything"}</span>
        <span className="num font-normal">{n}</span>
      </button>
    );
  };
  return (
    <div className="wrap grid items-start gap-y-0 pt-8 pb-24 lg:grid-cols-[13rem_minmax(0,1fr)] lg:pt-12 lg:pb-32">
      <SyncNote className="mb-6 lg:col-span-2" />
      <nav
        aria-label="Collections"
        className="-mx-[clamp(1.125rem,4vw,3rem)] flex gap-1.5 overflow-x-auto px-[clamp(1.125rem,4vw,3rem)] pt-1 scrollbar-none lg:sticky lg:top-32 lg:mx-0 lg:mt-10 lg:flex-col lg:overflow-visible lg:px-0"
      >
        {tab(null, 0)}
        {collections.map((c, i) => tab(c, i))}
        <button
          type="button"
          className="btn-ghost shrink-0 whitespace-nowrap text-teal lg:justify-start"
          onClick={() => setMaking(true)}
        >
          <Plus size={18} strokeWidth={2.6} aria-hidden /> New collection
        </button>
      </nav>

      <div className="sheet grain relative min-h-[30rem] bg-[#fffaf0] px-4 pt-5 pb-10 sm:px-8 lg:px-10 lg:pt-8">
        {/* Spiral binding */}
        <div
          aria-hidden
          className="absolute inset-y-4 left-3 hidden w-4 lg:block"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #e9dcae 0 5px, #bfb07e 5.5px 6.5px, #0000 7px) 0 0 / 16px 34px",
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:pl-4">
          <div className="flex min-w-0 items-center gap-1">
            <h2 className="h-lg text-teal">{current ?? "Everything"}</h2>
            {current && (
              <button
                type="button"
                className="icon-btn text-ink-soft"
                aria-label={`Delete the collection ${current}`}
                onClick={() => {
                  const keys = inside.map((s) => s.key);
                  drop(current);
                  set({ in: null });
                  toast(`${current} deleted. Everything in it is still saved.`, {
                    label: "Undo",
                    run: () => {
                      const s = useAvara.getState();
                      s.addCollection(current);
                      keys.forEach((k) => s.moveSaved(k, current));
                    },
                  });
                }}
              >
                <Trash2 size={18} strokeWidth={2.2} />
              </button>
            )}
          </div>
          {current && <PlanThese list={inside} />}
        </div>
        {inside.length > 0 && (
          <div role="group" aria-label="Show" className="mt-4 flex flex-wrap gap-2 lg:pl-4">
            <button type="button" className="slip" aria-pressed={!kind} onClick={() => set({ kind: null })}>
              All
            </button>
            {KINDS.map(([k, l]) => {
              const n = inside.filter((s) => s.kind === k).length;
              return (
                n > 0 && (
                  <button
                    key={k}
                    type="button"
                    className="slip"
                    aria-pressed={kind === k}
                    onClick={() => set({ kind: kind === k ? null : k })}
                  >
                    {l} <span className="num font-normal opacity-75">{n}</span>
                  </button>
                )
              );
            })}
          </div>
        )}
        {list.length ? (
          <ul
            aria-label={`${plural(list.length, "saved thing")}`}
            className="mt-9 gap-9 sm:columns-2 lg:pl-4 xl:columns-3"
          >
            {list.map((s, i) => (
              <li key={s.key} className="mb-10 break-inside-avoid pt-4">
                <Piece item={s} tilt={TILT[i % 6]} tape={TAPE[i % 6]} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            art="tent"
            title="An empty page"
            action={
              current ? (
                <Button look="paper" onClick={() => set({ in: null, kind: null })}>
                  See everything
                </Button>
              ) : undefined
            }
          >
            Pick this collection from the little menu under anything you&rsquo;ve saved and it moves in.
          </Empty>
        )}
      </div>
      <NewCollection open={making} onClose={() => setMaking(false)} onMade={(n) => set({ in: n, kind: null })} />
    </div>
  );
}
