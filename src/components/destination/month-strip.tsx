"use client";
import { useMounted } from "@/hooks";
import { cx, MONTHS } from "@/lib/format";

/** Twelve paper tabs. Good months are lime, and the current month gets a pin once the visitor's clock is known. */
export function MonthStrip({ best }: { best: number[] }) {
  const mounted = useMounted(),
    now = mounted ? new Date().getMonth() + 1 : 0;
  return (
    <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
      {MONTHS.map((m, i) => {
        const on = best.includes(i + 1);
        return (
          <li
            key={m}
            className={cx(
              "relative grid h-14 place-items-center text-[0.9375rem] font-bold",
              on ? "bg-lime text-teal" : "bg-[#efe3bd] text-ink-soft",
            )}
            style={{ borderRadius: "4px 6px 3px 7px", rotate: `${((i * 7) % 3) - 1}deg` }}
          >
            {m}
            <span className="sr-only">{on ? ", a good time to go" : ", not the best time"}</span>
            {now === i + 1 && (
              <span
                className="absolute -top-2.5 bg-teal px-1.5 text-xs font-bold text-ivory"
                style={{ borderRadius: "3px 5px 3px 4px" }}
              >
                <span className="sr-only">, </span>now
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
