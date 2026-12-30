/** Three charts, drawn with plain elements. Every one shows a single thing in a single colour and opens as a table. */
import { useId, useState, type ReactNode } from "react";
import type { Cohort, Point } from "../data/metrics";
import { cx, dayMonth, number, percent } from "./format";

/** Round numbers for the scale, always starting at zero. */
export function scale(max: number): number[] {
  if (max <= 4) return Array.from({ length: Math.max(1, max) + 1 }, (_, i) => i);
  const rough = max / 4,
    size = 10 ** Math.floor(Math.log10(rough)),
    step = [1, 2, 5, 10].map((m) => m * size).find((s) => s >= rough && Number.isInteger(s)) ?? Math.ceil(rough);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export function AsTable({ on, set }: { on: boolean; set: (on: boolean) => void }) {
  return (
    <button
      type="button"
      className="link min-h-6 text-sm font-bold text-teal"
      aria-pressed={on}
      onClick={() => set(!on)}
    >
      {on ? "Show as a chart" : "Show as a table"}
    </button>
  );
}

/** One column per day, week or month. The last one is lighter while its period is still running. */
export function Columns({
  title,
  note,
  aside,
  points,
  unit,
  name,
  short,
  height = 200,
}: {
  title: string;
  note?: ReactNode;
  aside?: ReactNode;
  points: Point[];
  /** What is counted: "people", "trips". */ unit: string;
  /** The period in full, for the table and the tooltip. */ name: (key: string) => string;
  /** The period in a few letters, for under the chart. */ short: (key: string) => string;
  height?: number;
}) {
  const [at, setAt] = useState<number | null>(null),
    [table, setTable] = useState(false),
    id = useId(),
    ticks = scale(Math.max(...points.map((p) => p.value))),
    top = ticks[ticks.length - 1],
    n = points.length,
    every = Math.ceil(n / 6),
    shown = at === null ? null : points[at];
  return (
    <figure aria-labelledby={id}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <figcaption>
          <h2 id={id} className="text-xl font-bold tracking-tight text-teal">
            {title}
          </h2>
          {note && <p className="mt-0.5 max-w-xl text-[0.9375rem] text-ink-soft">{note}</p>}
        </figcaption>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {aside}
          <AsTable on={table} set={setTable} />
        </div>
      </div>
      {table ? (
        <div className="max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-label={`${title}, as a table`}>
          <table className="grid-table num">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col" className="text-right first-letter:uppercase">
                  {unit}
                </th>
              </tr>
            </thead>
            <tbody>
              {points.toReversed().map((p) => (
                <tr key={p.key}>
                  <td>
                    {name(p.key)}
                    {p.soFar && <span className="text-ink-soft"> (so far)</span>}
                  </td>
                  <td className="text-right font-semibold">{number(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex">
          <div
            aria-hidden
            className="num relative w-9 shrink-0 text-right text-[0.8125rem] text-ink-soft"
            style={{ height }}
          >
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute right-2.5 translate-y-1/2 leading-none"
                style={{ bottom: `${(t / top) * 100}%` }}
              >
                {number(t)}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div
              role="group"
              aria-roledescription="chart"
              aria-label={`${title}. Use the left and right arrow keys to read each column.`}
              tabIndex={0}
              className="relative"
              style={{ height }}
              onPointerLeave={() => setAt(null)}
              onBlur={() => setAt(null)}
              onFocus={() => setAt((i) => i ?? n - 1)}
              onKeyDown={(e) => {
                const move = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key];
                if (!move) return;
                e.preventDefault();
                setAt((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + move)));
              }}
            >
              {ticks.map((t) => (
                <i
                  key={t}
                  aria-hidden
                  className={cx("absolute inset-x-0 border-t", t ? "border-rule" : "border-ink-soft/50")}
                  style={{ bottom: `${(t / top) * 100}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end">
                {points.map((p, i) => (
                  <div
                    key={p.key}
                    className="flex h-full flex-1 items-end justify-center px-px"
                    onPointerEnter={() => setAt(i)}
                    onPointerDown={() => setAt(i)}
                  >
                    <i
                      className={cx(
                        "block w-full max-w-6 rounded-t-[4px] transition-[background-color]",
                        i === at ? "bg-teal-deep" : p.soFar ? "bg-mark/45" : "bg-mark",
                      )}
                      style={{ height: `${(p.value / top) * 100}%` }}
                    />
                  </div>
                ))}
              </div>
              {shown && at !== null && (
                <div
                  className="pointer-events-none absolute -top-2 z-10 rounded-[5px_8px_4px_9px] bg-teal px-3 py-2 text-ivory shadow-lg"
                  style={{
                    left: `${((at + 0.5) / n) * 100}%`,
                    // Slides from its left edge to its right edge, so it never leaves the chart.
                    transform: `translateX(-${((at + 0.5) / n) * 100}%)`,
                  }}
                >
                  <b className="block text-lg leading-tight whitespace-nowrap">
                    {number(shown.value)}{" "}
                    {shown.value === 1 ? unit.replace(/^people$/, "person").replace(/s$/, "") : unit}
                  </b>
                  <span className="text-sm whitespace-nowrap">
                    {name(shown.key)}
                    {shown.soFar && ", so far"}
                  </span>
                </div>
              )}
              <span role="status" className="sr-only">
                {shown && `${name(shown.key)}: ${number(shown.value)} ${unit}${shown.soFar ? " so far" : ""}`}
              </span>
            </div>
            <div aria-hidden className="relative mt-2 h-5 text-[0.8125rem] text-ink-soft">
              {points.map(
                (p, i) =>
                  (n - 1 - i) % every === 0 && (
                    <span
                      key={p.key}
                      className={cx(
                        "absolute whitespace-nowrap",
                        i === n - 1 ? "right-0" : "-translate-x-1/2",
                        // Half as many on a phone, so they don't run into each other.
                        ((n - 1 - i) / every) % 2 === 1 && "max-sm:hidden",
                      )}
                      style={i === n - 1 ? undefined : { left: `${((i + 0.5) / n) * 100}%` }}
                    >
                      {short(p.key)}
                    </span>
                  ),
              )}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}

/** Longest bar first or a fixed order of steps, with the number at the tip. */
export function Bars({
  rows,
  label,
}: {
  label: string;
  rows: { key: string; name: ReactNode; value: number; aside?: ReactNode }[];
}) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul aria-label={label} className="grid gap-3.5">
      {rows.map((r) => (
        <li key={r.key} className="grid gap-x-4 gap-y-1 sm:grid-cols-[9.5rem_minmax(0,1fr)_6.5rem] sm:items-center">
          <span className="font-semibold">{r.name}</span>
          <span className="flex items-center gap-2.5">
            <i
              aria-hidden
              className="block h-5 min-w-0.5 rounded-r-[4px] bg-mark"
              style={{ width: `calc((100% - 3.5rem) * ${r.value / top})` }}
            />
            <b className="num">{number(r.value)}</b>
          </span>
          <span className="text-[0.9375rem] text-ink-soft sm:text-right">{r.aside}</span>
        </li>
      ))}
    </ul>
  );
}

const PAPER = [255, 253, 243],
  MARK = [10, 111, 108];
/** Six steps from paper to chart ink. In between the last two no text colour would be readable, so that gap is skipped. */
const STEPS: [under: number, ink: number][] = [
  [0.05, 0.08],
  [0.15, 0.22],
  [0.25, 0.38],
  [0.35, 0.54],
  [0.5, 0.66],
  [Infinity, 1],
];
const shade = (part: number) => {
  const k = STEPS.find(([under]) => part < under)![1];
  return `rgb(${PAPER.map((c, i) => Math.round(c + (MARK[i] - c) * k)).join(" ")})`;
};

/** Of the people who joined in one week, the share who came back in each week after it. Darker is better. */
export function Returning({ rows }: { rows: Cohort[] }) {
  const weeks = rows.length - 1;
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Who came back, week by week">
      <table className="num w-full min-w-xl border-separate border-spacing-[2px] text-[0.9375rem]">
        <thead>
          <tr className="text-ink-soft">
            <th scope="col" className="py-1.5 pr-3 text-left font-semibold">
              Joined in the week of
            </th>
            <th scope="col" className="pr-3 text-right font-semibold">
              People
            </th>
            {Array.from({ length: weeks }, (_, i) => (
              <th key={i} scope="col" className="font-semibold">
                {i === 0 ? "1 week later" : i + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.week}>
              <th scope="row" className="pr-3 text-left font-semibold whitespace-nowrap">
                {dayMonth(r.week)}
              </th>
              <td className="pr-3 text-right">{number(r.size)}</td>
              {Array.from({ length: weeks }, (_, i) => {
                const cell = r.back[i];
                if (!cell) return <td key={i} />;
                const part = r.size ? cell.count / r.size : 0;
                return (
                  <td
                    key={i}
                    className={cx("rounded-[3px] px-2 py-2 text-center", part >= 0.5 ? "text-paper" : "text-ink")}
                    style={{ background: shade(part) }}
                    title={`${number(cell.count)} of ${number(r.size)}${cell.soFar ? ", week not over yet" : ""}`}
                  >
                    {percent(cell.count, r.size)}
                    {cell.soFar && <span aria-label=" so far">*</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
