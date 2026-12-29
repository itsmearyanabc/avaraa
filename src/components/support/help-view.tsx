"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Empty } from "@/components/ui/feedback";
import { help, type HelpItem } from "@/data/help";

function Answer({ item, open }: { item: HelpItem; open?: boolean }) {
  return (
    <details open={open || undefined} className="group/q">
      <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        {item.q}
        <Plus
          size={21}
          strokeWidth={2.6}
          aria-hidden
          className="shrink-0 text-teal transition-transform duration-200 group-open/q:rotate-45"
        />
      </summary>
      <div className="pr-10 pb-5">
        <p>{item.a}</p>
        {item.link && (
          <Link href={item.link[1]} className="link mt-1.5 inline-flex min-h-9 items-center font-semibold text-teal">
            {item.link[0]}
          </Link>
        )}
      </div>
    </details>
  );
}

export function HelpView() {
  const [q, setQ] = useState(""),
    words = useDeferredValue(q).toLowerCase().split(/\s+/).filter(Boolean);
  const groups = help
      .map((g) => ({
        ...g,
        items: g.items.filter((i) => words.every((w) => `${i.q} ${i.a}`.toLowerCase().includes(w))),
      }))
      .filter((g) => g.items.length),
    n = groups.reduce((a, g) => a + g.items.length, 0);
  return (
    <div className="wrap relative pb-20 lg:pb-28">
      <div
        className="sheet relative z-20 -mt-2 flex max-w-xl items-center gap-3 px-4"
        style={{ borderRadius: "6px 10px 7px 12px" }}
      >
        <Search size={21} strokeWidth={2.4} aria-hidden className="shrink-0 text-teal" />
        <label htmlFor="help-q" className="sr-only">
          Search help
        </label>
        <input
          id="help-q"
          data-inset
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Budget, sharing, Hindi..."
          className="min-h-14 w-full bg-transparent text-lg placeholder:text-[#6a7b78]"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {words.length ? `${n} answers` : ""}
      </p>
      {groups.length ? (
        <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
          {groups.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-t`} className="scroll-mt-28">
              <h2 id={`${g.id}-t`} className="h-md text-teal">
                {g.title}
              </h2>
              <div className="mt-2 divide-y divide-dashed divide-[#c9b988]">
                {g.items.map((i) => (
                  <Answer key={i.q} item={i} open={words.length > 0} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty art="compass" title="No answer for that one">
          Try a different word, or ask Avara in the planner.
        </Empty>
      )}
    </div>
  );
}
