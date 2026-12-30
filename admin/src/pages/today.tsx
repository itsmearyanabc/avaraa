import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { businessDue, countdown, isUrgent, reportDue, type Due } from "../data/deadlines";
import {
  activePeople,
  cohorts,
  funnel,
  headline,
  newPeople,
  tripsThatHappened,
  type Headline,
  type Rhythm,
} from "../data/metrics";
import { placeName } from "../data/places";
import { maySee, useSession } from "../data/session";
import type { Business, Report } from "../data/types";
import { Bars, Columns, Returning } from "../ui/charts";
import { clock, cx, dayMonth, fullDate, monthYear, number, percent, plural, weekdayDate } from "../ui/format";
import { Button, Choices, Head, Leaf, Load } from "../ui/parts";
import { A, useSearch } from "../ui/router";
import { useWaiting } from "../ui/shell";

interface Row {
  id: string;
  href: string;
  what: string;
  about: string;
  due: Due;
  first: boolean;
}
const reportRow = (r: Report, now: Date): Row => ({
  id: r.id,
  href: `/reports/${r.id}`,
  what: r.kind,
  about: r.about ?? "No listing named",
  due: reportDue(r, now)!,
  first: isUrgent(r),
});
const businessRow = (b: Business, now: Date): Row => ({
  id: b.id,
  href: `/businesses/${b.id}`,
  what: `Check ${b.name}`,
  about: `${b.kind}, ${placeName(b.place)}`,
  due: businessDue(b, now)!,
  first: false,
});

/** Everything that waits for someone, most pressing on top, like a departures board. */
function Board() {
  const { me } = useSession(),
    waiting = useWaiting(),
    asked = [
      ...(maySee(me.role, "reports") ? [waiting.reports] : []),
      ...(maySee(me.role, "businesses") ? [waiting.businesses] : []),
    ] as UseQueryResult<unknown>[];
  if (!asked.length) return null;
  const now = new Date(),
    failed = asked.find((q) => q.isError),
    loading = asked.some((q) => q.isPending),
    rows = [
      ...(waiting.reports.data ?? []).map((r) => reportRow(r, now)),
      ...(waiting.businesses.data ?? []).map((b) => businessRow(b, now)),
    ].sort((a, b) => Number(b.first) - Number(a.first) || a.due.at.getTime() - b.due.at.getTime());
  return (
    <section
      aria-labelledby="board"
      className="on-dark mb-6 rounded-[5px_8px_4px_9px] bg-teal px-5 pt-5 pb-3 text-ivory sm:px-7 sm:pt-6"
    >
      <h2 id="board" className="text-xl font-bold tracking-tight">
        Waiting for you
      </h2>
      {failed ? (
        <div role="alert" className="grid justify-items-start gap-3 py-4">
          <p>This didn&rsquo;t load, so don&rsquo;t take it as an empty list.</p>
          <Button look="lime" onClick={() => asked.forEach((q) => q.refetch())}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div role="status" aria-label="Loading" className="grid gap-3 py-4">
          {[1, 2, 3].map((i) => (
            <span key={i} className="block h-9 rounded bg-ivory/10" />
          ))}
        </div>
      ) : rows.length ? (
        <ul className="mt-2 divide-y divide-ivory/20">
          {rows.slice(0, 7).map((r) => (
            <li key={r.id}>
              <A
                href={r.href}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-0.5 py-3 sm:grid-cols-[8.5rem_minmax(0,1.5fr)_minmax(0,1fr)_9rem]"
              >
                <span
                  className={cx(
                    "num order-2 text-right font-bold sm:order-none sm:text-left",
                    r.due.late ? "text-sun" : "text-lime",
                  )}
                >
                  {countdown(r.due, now)}
                </span>
                <span className="font-semibold decoration-lime decoration-2 underline-offset-4 group-hover:underline">
                  {r.first && (
                    <b className="mr-2 inline-block rounded-[4px_6px_3px_6px] bg-sunset px-2 text-sm text-ink">First</b>
                  )}
                  {r.what}
                </span>
                <span className="order-3 text-[0.9375rem] text-ivory/85 sm:order-none">{r.about}</span>
                <span className="order-4 text-right text-[0.9375rem] text-ivory/85 sm:order-none">{r.due.what}</span>
              </A>
            </li>
          ))}
          {rows.length > 7 && (
            <li className="py-3 text-ivory/85">And {number(rows.length - 7)} more on their own pages.</li>
          )}
        </ul>
      ) : (
        <p className="display py-5 text-2xl text-lime">Nothing is waiting. Go outside.</p>
      )}
    </section>
  );
}

const change = (now: number, before: number, than: string) => {
  const by = now - before;
  return by === 0 ? `Same as ${than}` : `${number(Math.abs(by))} ${by > 0 ? "more" : "fewer"} than ${than}`;
};

function Numbers({ h }: { h: Headline }) {
  const items: [name: string, value: ReactNode, means: string, note?: string][] = [
    [
      "Yesterday (DAU)",
      number(h.dau),
      "People who came by in one day.",
      change(h.dau, h.dauWeekBefore, "a week before"),
    ],
    ["Last 7 days (WAU)", number(h.wau), "Different people, each counted once."],
    ["Last 30 days (MAU)", number(h.mau), "Different people, each counted once."],
    [
      "Stickiness (DAU \u00f7 MAU)",
      h.stickiness === null ? "\u2013" : percent(h.stickiness, 1),
      "The month\u2019s people you see on an ordinary day. Travel apps sit low, because nobody travels daily.",
    ],
    [
      "New this week",
      number(h.newThisWeek),
      "Accounts made since Monday.",
      `${number(h.newLastWeek)} in the whole of last week`,
    ],
    ["Everyone", number(h.everyone), "Accounts there are now."],
  ];
  return (
    <>
      <p className="mb-5 max-w-3xl border-l-3 border-sun pl-3.5">
        <b>
          {number(h.counted)} of {plural(h.everyone, "person", "people")} let us count their visits
          {h.everyone > 0 && ` (${percent(h.counted, h.everyone)})`}.
        </b>{" "}
        DAU, WAU, MAU and everything about coming back is about them. The rest said no, or weren&rsquo;t asked.
      </p>
      <dl className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(([name, value, means, note]) => (
          <div
            key={name}
            className="grid grid-cols-[minmax(0,1fr)_auto] content-start items-baseline gap-x-6 border-t border-dashed border-line py-4 sm:grid-cols-1"
          >
            <dt className="font-bold text-teal">{name}</dt>
            <dd className="row-span-2 self-center text-4xl leading-none font-semibold tracking-tight text-ink sm:row-auto sm:mt-1 sm:self-auto">
              {value}
            </dd>
            <dd className="mt-1 text-[0.9375rem] text-ink-soft sm:mt-2">
              {note && <span className="block font-semibold text-ink">{note}</span>}
              {means}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const RHYTHMS: Record<
  Rhythm,
  { title: string; note: string; name: (k: string) => string; short: (k: string) => string }
> = {
  day: { title: "Active people, day by day", note: "DAU over the last 30 days.", name: weekdayDate, short: dayMonth },
  week: {
    title: "Active people, week by week",
    note: "WAU over the last 12 weeks, Monday to Sunday.",
    name: (k) => `Week of ${dayMonth(k)}`,
    short: dayMonth,
  },
  month: {
    title: "Active people, month by month",
    note: "MAU over the last 12 calendar months.",
    name: monthYear,
    short: (k) => monthYear(k).slice(0, 3),
  },
};

export function Today() {
  const { source, today } = useSession(),
    client = useQueryClient(),
    asked = useSearch().get("by"),
    rhythm: Rhythm = asked === "week" || asked === "month" ? asked : "day",
    ask = <T,>(name: string, run: () => Promise<T>) => ({ queryKey: ["numbers", name, today], queryFn: run }),
    trips = useQuery(ask("trips", () => tripsThatHappened(source, today))),
    numbers = useQuery(ask("headline", () => headline(source, today))),
    active = useQuery(ask(`active-${rhythm}`, () => activePeople(source, today, rhythm))),
    joined = useQuery(ask("new", () => newPeople(source, today))),
    steps = useQuery(ask("funnel", () => funnel(source, today))),
    back = useQuery(ask("cohorts", () => cohorts(source, today))),
    week = (k: string) => `Week of ${dayMonth(k)}`,
    shape = RHYTHMS[rhythm];
  return (
    <>
      <Head title="Today" lead={fullDate(new Date())}>
        <p className="flex items-center gap-3 text-[0.9375rem] text-ink-soft">
          {numbers.dataUpdatedAt > 0 && `Counted at ${clock(new Date(numbers.dataUpdatedAt))}`}
          <Button look="ghost" onClick={() => client.invalidateQueries()} className="text-teal">
            <RefreshCw aria-hidden className="size-4" /> Count again
          </Button>
        </p>
      </Head>
      <Board />
      <div className="grid gap-6">
        <Leaf>
          <Load from={trips}>
            {(points) => {
              const full = points.slice(-5, -1).reduce((sum, p) => sum + p.value, 0);
              return (
                <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-teal">Trips that really happened</h2>
                    <p className="mt-3 text-7xl leading-none font-semibold tracking-tight">{number(full)}</p>
                    <p className="mt-3 font-semibold">In the last four full weeks</p>
                    <p className="mt-2 text-ink-soft">
                      This is the number to care about. A plan nobody follows is only more scrolling.
                    </p>
                  </div>
                  <Columns
                    title="Week by week"
                    points={points}
                    unit="trips"
                    name={week}
                    short={dayMonth}
                    height={170}
                  />
                </div>
              );
            }}
          </Load>
        </Leaf>
        <Leaf
          title="How many people"
          note="People with an account. Visitors without one will be counted by Google Analytics, once it is connected."
        >
          <Load from={numbers} lines={6}>
            {(h) => <Numbers h={h} />}
          </Load>
        </Leaf>
        <Leaf>
          <Load from={active} lines={6}>
            {(points) => (
              <Columns
                title={shape.title}
                note={shape.note}
                aside={
                  <Choices<Rhythm>
                    name="Count by"
                    param="by"
                    value={rhythm}
                    options={[
                      { key: "day", name: "Daily" },
                      { key: "week", name: "Weekly" },
                      { key: "month", name: "Monthly" },
                    ]}
                  />
                }
                points={points}
                unit="people"
                name={shape.name}
                short={shape.short}
              />
            )}
          </Load>
        </Leaf>
        <div className="grid gap-6 xl:grid-cols-2">
          <Leaf
            title="From joining to going"
            note="People who joined in the last eight weeks and let us count them, and how far they have got."
          >
            <Load from={steps}>
              {({ steps: list, soon }) => (
                <>
                  <Bars
                    label="From joining to going"
                    rows={list.map((s, i) => ({
                      key: s.step,
                      name: s.name,
                      value: s.people,
                      aside: i ? `${percent(s.people, list[0].people)} of them` : "",
                    }))}
                  />
                  <p className="mt-5 border-t border-dashed border-line pt-4 text-[0.9375rem] text-ink-soft">
                    <b className="text-ink">{percent(soon, list[0].people)}</b> saved a plan within a week of joining.
                    That first week decides most of the rest.
                  </p>
                </>
              )}
            </Load>
          </Leaf>
          <Leaf>
            <Load from={joined}>
              {(points) => (
                <Columns
                  title="New people"
                  note="Accounts made, week by week."
                  points={points}
                  unit="people"
                  name={week}
                  short={dayMonth}
                />
              )}
            </Load>
          </Leaf>
        </div>
        <Leaf
          title="Do they come back?"
          note="Each row is the people who joined in one week and let us count them. Read across to see what share came by again, 1, 2, 3 weeks later."
        >
          <Load from={back} lines={8}>
            {(rows) => (
              <>
                <Returning rows={rows} />
                <p className="mt-4 text-[0.9375rem] text-ink-soft">
                  * This week isn&rsquo;t over, so these will still grow.
                </p>
              </>
            )}
          </Load>
        </Leaf>
      </div>
    </>
  );
}
