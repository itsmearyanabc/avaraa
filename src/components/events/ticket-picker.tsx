"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/form";
import { dayLabel, inr, money, parseDay, plural, uid } from "@/lib/format";
import { useAvara } from "@/store";
import type { AvaraEvent } from "@/types";

const MAX = 6;
/** Ticket categories with a count each. Sold-out ones stay visible but can't be picked. */
export function TicketPicker({ event: e, date }: { event: AvaraEvent; date: string }) {
  const [n, setN] = useState<Record<string, number>>({}),
    router = useRouter(),
    upsert = useAvara((s) => s.upsertBooking);
  const count = Object.values(n).reduce((a, b) => a + b, 0),
    total = e.tickets.reduce((s, t) => s + (n[t.name] ?? 0) * t.price, 0),
    gone = e.tickets.every((t) => t.state === "sold-out");
  const go = () => {
    const id = uid("bk"),
      picked = e.tickets.filter((t) => n[t.name]);
    upsert({
      id,
      kind: "event",
      ref: e.slug,
      title: e.title,
      photo: e.photo,
      date,
      qty: count,
      amount: total,
      status: "draft",
      createdAt: new Date().toISOString(),
      sub: `${plural(count, "ticket")}, ${e.venue}`,
      lines: picked.map((t) => ({ label: `${t.name} × ${n[t.name]}`, amount: t.price * n[t.name] })),
    });
    router.push(`/checkout?booking=${id}`);
  };
  return (
    <div>
      <ul className="divide-y divide-dashed divide-[#c9b988]">
        {e.tickets.map((t) => {
          const have = n[t.name] ?? 0,
            out = t.state === "sold-out";
          return (
            <li key={t.name} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
              <div className={out ? "text-ink-soft" : undefined}>
                <h3 className={out ? "text-lg font-bold line-through decoration-2" : "text-lg font-bold"}>{t.name}</h3>
                <p className="num">
                  <strong>{inr(t.price)}</strong>
                  {t.state === "few" && <span className="text-ink-soft">, limited seating</span>}
                </p>
              </div>
              {out ? (
                <p className="font-bold text-ink-soft">Sold out</p>
              ) : (
                <Stepper
                  hideLabel
                  label={`${t.name} tickets`}
                  value={have}
                  min={0}
                  max={Math.min(MAX, have + MAX - count)}
                  onChange={(v) => setN({ ...n, [t.name]: v })}
                />
              )}
            </li>
          );
        })}
      </ul>
      <div
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-2 border-dashed border-line pt-4"
        aria-live="polite"
      >
        <p className="num">
          {gone ? (
            <span className="font-semibold">Every ticket has gone.</span>
          ) : count ? (
            <>
              <strong className="text-2xl text-teal">{money(total)}</strong>{" "}
              <span className="text-ink-soft">for {plural(count, "ticket")}</span>
            </>
          ) : (
            <span className="text-ink-soft">
              Up to {MAX} per person, {dayLabel(parseDay(date))}
            </span>
          )}
        </p>
        <Button disabled={!count} onClick={go}>
          {gone ? "Sold out" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
