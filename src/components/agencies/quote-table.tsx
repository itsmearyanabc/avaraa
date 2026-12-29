"use client";
import { useQuery } from "@tanstack/react-query";
import { Doodle } from "@/components/brand/doodle";
import { DemoTag, Failure, Skeletons, Verified } from "@/components/ui/feedback";
import { agencyBySlug } from "@/data/agencies";
import { cx, isSample, money, plural } from "@/lib/format";
import { api } from "@/services";
import type { Quotation, QuoteRequest } from "@/types";

const ROWS: { label: string; get: (q: Quotation) => string }[] = [
  { label: "Stay", get: (q) => q.stay },
  { label: "Transport", get: (q) => q.transport },
  { label: "Meals", get: (q) => q.meals },
  { label: "If you cancel", get: (q) => q.cancellation },
  { label: "Price held for", get: (q) => plural(q.validDays, "day") },
];

/** Side-by-side quotations. The lowest total gets a pencil ring, but the ring is never the only cue. */
export function QuoteTable({ request }: { request: QuoteRequest }) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["quotes", request.id, request.agencySlugs],
    queryFn: () => api.agencies.sampleQuotes(request),
  });
  if (isError) return <Failure retry={() => refetch()} what="these quotations" />;
  if (!data) return <Skeletons n={1} item="h-64" />;
  const low = Math.min(...data.map((q) => q.total));
  return (
    <div>
      {data.some(isSample) && (
        <DemoTag>Sample quotations. The figures are made up to show how comparing works.</DemoTag>
      )}
      <div
        className="-mx-1 mt-3 overflow-x-auto px-1 pb-2"
        tabIndex={0}
        role="region"
        aria-label="Quotation comparison, scrolls sideways"
      >
        <table className="w-full border-collapse text-left" style={{ minWidth: `${7 + data.length * 10}rem` }}>
          <thead>
            <tr className="align-bottom">
              <td className="w-28" />
              {data.map((q) => {
                const a = agencyBySlug(q.agencySlug)!;
                return (
                  <th key={q.id} scope="col" className="px-3 pb-2">
                    <span className="block font-bold text-teal">{a.name}</span>
                    <Verified record={a.verification} className="font-medium!" />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-dashed divide-[#c9b988] border-y-2 border-teal">
            <tr>
              <th scope="row" className="py-4 pr-3 font-semibold">
                Total
              </th>
              {data.map((q) => (
                <td key={q.id} className="num px-3 py-4">
                  <span className="relative inline-block text-xl font-bold">
                    {money(q.total)}
                    {q.total === low && data.length > 1 && (
                      <Doodle
                        name="circle"
                        stretch
                        className="absolute -inset-x-3 -inset-y-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1.5rem)] text-sunset"
                      />
                    )}
                  </span>
                  <span className={cx("mt-1 block text-[0.9375rem] text-ink-soft")}>
                    {money(q.total / request.travellers)} each{q.total === low && data.length > 1 && ", lowest"}
                  </span>
                </td>
              ))}
            </tr>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="py-3 pr-3 font-semibold">
                  {r.label}
                </th>
                {data.map((q) => (
                  <td key={q.id} className="px-3 py-3 align-top">
                    {r.get(q)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-ink-soft">
        The lowest price isn&rsquo;t always the best trip. Read what each one includes.
      </p>
    </div>
  );
}
