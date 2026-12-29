"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Choices, Range } from "@/components/ui/form";
import { computeBudget, tierLabel } from "@/lib/budget";
import { cx, money } from "@/lib/format";
import { editTrip } from "@/lib/planner/edit";
import type { StayTier, Trip } from "@/types";
import { BudgetLines } from "./budget-lines";

type Edit = (fn: (t: Trip) => Trip, said?: string) => void;

/** One line: what the trip comes to, and how that sits against the budget. */
export function BudgetLine({ trip, className }: { trip: Trip; className?: string }) {
  const b = computeBudget(trip),
    over = (b.left ?? 0) < 0,
    share = b.limit ? Math.min(1, b.total / b.limit) : 0;
  return (
    <div className={className}>
      <p className="num">
        <strong className="text-2xl text-teal">{money(b.total)}</strong>{" "}
        <span className="text-ink-soft">estimated{trip.travellers > 1 && `, ${money(b.perPerson)} each`}</span>
      </p>
      {b.limit !== undefined && (
        <>
          <div
            aria-hidden
            className="mt-1.5 h-3 overflow-hidden bg-[#e9dcb4]"
            style={{ borderRadius: "4px 7px 3px 6px" }}
          >
            <div
              className={cx(
                "h-full origin-left transition-transform duration-500 ease-paper",
                over ? "bg-sunset" : "bg-ocean",
              )}
              style={{ transform: `scaleX(${share})` }}
            />
          </div>
          <p className={cx("num mt-1 text-[0.9375rem] font-semibold", over ? "text-sunset-deep" : "text-ocean-deep")}>
            {over ? `${money(-b.left!)} over your ${money(b.limit)}` : `${money(b.left!)} left of ${money(b.limit)}`}
          </p>
        </>
      )}
    </div>
  );
}

/** Editable budget: the limit, the comfort level and an itemised receipt. */
export function BudgetCard({ trip, edit, className }: { trip: Trip; edit?: Edit; className?: string }) {
  const b = computeBudget(trip),
    [top] = useState(() => Math.ceil(Math.max(b.total * 1.8, 20000, trip.budget ?? 0) / 5000) * 5000),
    max = Math.max(top, trip.budget ?? 0),
    over = (b.left ?? 0) < 0;
  return (
    <div className={className}>
      <BudgetLine trip={trip} className="mb-5" />
      <BudgetLines lines={b.lines} compact={!!edit} />
      {edit && (
        <div className="mt-5 space-y-4 border-t-2 border-dashed border-line pt-5">
          <Range
            label="Keep it under"
            min={2000}
            max={max}
            step={500}
            value={trip.budget ?? Math.min(max, Math.ceil(b.total / 500) * 500)}
            format={money}
            onChange={(v) => edit((t) => editTrip.setBudget(t, v))}
          />
          {over && (
            <Button
              look="teal"
              small
              className="w-full"
              onClick={() => edit(editTrip.fitBudget, "Trimmed to fit your budget")}
            >
              Make it fit
            </Button>
          )}
          <Choices
            legend="Comfort"
            options={(Object.keys(tierLabel) as StayTier[]).map((id) => ({ id, label: tierLabel[id] }))}
            value={trip.tier}
            onChange={(v) => edit((t) => editTrip.setTier(t, v))}
          />
        </div>
      )}
      <p className="mt-4 text-sm text-ink-soft">Estimates from typical prices, not live fares.</p>
    </div>
  );
}
