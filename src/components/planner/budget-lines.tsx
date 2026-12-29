import { money } from "@/lib/format";
import type { Budget, BudgetLine } from "@/types";

const INK: Record<BudgetLine["key"], string> = {
  travel: "bg-teal",
  stay: "bg-ocean",
  food: "bg-sunset",
  local: "bg-sun",
  activities: "bg-lime",
};
/** Itemised costs with a proportion bar. The bar is decorative because every amount is written out. */
export function BudgetLines({ lines, compact }: { lines: Budget["lines"]; compact?: boolean }) {
  const total = lines.reduce((s, l) => s + l.amount, 0) || 1;
  return (
    <>
      <div aria-hidden className="mb-3 flex h-4 gap-[2px] overflow-hidden" style={{ borderRadius: "4px 6px 3px 7px" }}>
        {lines
          .filter((l) => l.amount > 0)
          .map((l) => (
            <span key={l.key} className={INK[l.key]} style={{ flexGrow: l.amount / total }} />
          ))}
      </div>
      <dl className="divide-y divide-dashed divide-[#c9b988]">
        {lines.map((l) => (
          <div key={l.key} className="flex items-start justify-between gap-4 py-2">
            <dt className="flex min-w-0 gap-2.5">
              <span aria-hidden className={`mt-1.5 size-3 shrink-0 rounded-[3px] ${INK[l.key]}`} />
              <span>
                <span className="font-semibold">{l.label}</span>
                {!compact && <span className="block text-[0.9375rem] text-ink-soft">{l.basis}</span>}
              </span>
            </dt>
            <dd className="num shrink-0 font-semibold">{money(l.amount)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
