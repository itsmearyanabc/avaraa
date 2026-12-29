"use client";
import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { Photo } from "@/components/brand/print";
import { Button } from "@/components/ui/button";
import { destinationBySlug } from "@/data/destinations";
import { money, plural } from "@/lib/format";
import type { Agency } from "@/types";
import { QuoteDialog, type QuoteSeed } from "./quote-form";

/** Button that opens the quotation form for one agency. */
export function AskButton({
  agency,
  children,
  look,
}: {
  agency: Agency;
  children: string;
  look?: "primary" | "teal" | "paper";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button look={look} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <QuoteDialog open={open} onClose={() => setOpen(false)} seed={{ agencies: [agency.slug] }} />
    </>
  );
}

/** Brochure pages. What's left out is printed as clearly as what's included. */
export function Packages({ agency: a }: { agency: Agency }) {
  const [seed, setSeed] = useState<QuoteSeed | null>(null);
  return (
    <>
      <ul className="mt-6 space-y-8">
        {a.packages.map((p) => {
          const d = destinationBySlug(p.destination)!;
          return (
            <li key={p.id} className="sheet relative grid md:grid-cols-[17rem_minmax(0,1fr)]">
              <div className="photo-img aspect-[16/9] md:aspect-auto">
                <Photo id={d.photos[1]} alt="" sizes="(min-width:768px) 272px, 92vw" />
              </div>
              <div className="px-5 pt-5 pb-6 sm:px-7">
                <h3 className="h-md text-teal">{p.title}</h3>
                <p className="text-ink-soft">
                  {plural(p.days, "day")} in {d.name}
                </p>
                <div className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <div>
                    <h4 className="font-bold">Included</h4>
                    <ul className="mt-1 space-y-1">
                      {p.includes.map((x) => (
                        <li key={x} className="flex gap-2.5">
                          <Check size={18} strokeWidth={3} aria-hidden className="mt-0.75 shrink-0 text-ocean-deep" />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold">Not included</h4>
                    <ul className="mt-1 space-y-1 text-ink-soft">
                      {p.excludes.map((x) => (
                        <li key={x} className="flex gap-2.5">
                          <Minus size={18} strokeWidth={3} aria-hidden className="mt-0.75 shrink-0" />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-line pt-4">
                  <p className="num">
                    <strong className="text-2xl text-teal">{money(p.perPerson)}</strong>{" "}
                    <span className="text-ink-soft">each</span>
                  </p>
                  <Button
                    look="teal"
                    small
                    onClick={() =>
                      setSeed({ agencies: [a.slug], destination: p.destination, days: p.days, budget: p.perPerson * 2 })
                    }
                  >
                    Ask about this
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <QuoteDialog open={!!seed} onClose={() => setSeed(null)} seed={seed ?? undefined} />
    </>
  );
}
