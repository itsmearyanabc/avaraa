/** Turns counts into the numbers on the Today and Places pages. The same sums run on real and on sample data. */
import { addDays, addMonths, label, monthOf, weekOf, type Step } from "./labels";
import { PLACES } from "./places";
import type { Source } from "./types";

export interface Point {
  key: string;
  value: number;
  /** The period isn't over yet, so the number will still grow. */ soFar?: boolean;
}
export type Rhythm = "day" | "week" | "month";

/** The last `n` periods, oldest first, ending with the one we are in. */
export function periods(rhythm: Rhythm, today: string, n: number): string[] {
  const back = Array.from({ length: n }, (_, i) => i - n + 1);
  if (rhythm === "day") return back.map((i) => addDays(today, i));
  if (rhythm === "week") return back.map((i) => addDays(weekOf(today), i * 7));
  return back.map((i) => addMonths(monthOf(today), i));
}

const series = async (source: Source, keys: string[], of: (key: string) => string): Promise<Point[]> => {
  const values = await Promise.all(keys.map((key) => source.count(of(key))));
  return keys.map((key, i) => ({ key, value: values[i], soFar: i === keys.length - 1 }));
};

/** Different people who came by in each day, week or month: the history of DAU, WAU and MAU. */
export const activePeople = (source: Source, today: string, rhythm: Rhythm) =>
  series(source, periods(rhythm, today, rhythm === "day" ? 30 : 12), label[rhythm]);
export const newPeople = (source: Source, today: string) =>
  series(source, periods("week", today, 12), (week) => label.step("join", week));
export const tripsThatHappened = (source: Source, today: string) =>
  series(source, periods("week", today, 12), label.happened);

export interface Headline {
  everyone: number;
  /** People who let us count their visits. Every number below about coming by is about them. */ counted: number;
  newThisWeek: number;
  newLastWeek: number;
  /** Yesterday, because today isn't over. */ dau: number;
  dauWeekBefore: number;
  wau: number;
  mau: number;
  /** Average day of the last 30 full days, as a share of the month's people. */ stickiness: number | null;
}
export async function headline(source: Source, today: string): Promise<Headline> {
  const thisWeek = weekOf(today),
    fullDays = Array.from({ length: 30 }, (_, i) => addDays(today, -1 - i));
  const [everyone, counted, newThisWeek, newLastWeek, wau, mau, days] = await Promise.all([
    source.count(label.step("join")),
    source.count(label.counted()),
    source.count(label.step("join", thisWeek)),
    source.count(label.step("join", addDays(thisWeek, -7))),
    source.seenSince(addDays(today, -6)),
    source.seenSince(addDays(today, -29)),
    Promise.all(fullDays.map((day) => source.count(label.day(day)))),
  ]);
  const average = days.reduce((a, b) => a + b, 0) / days.length;
  return {
    everyone,
    counted,
    newThisWeek,
    newLastWeek,
    dau: days[0],
    dauWeekBefore: days[7],
    wau,
    mau,
    stickiness: mau ? average / mau : null,
  };
}

export interface Cohort {
  week: string;
  size: number;
  /** Share of them who came back 1, 2, 3... weeks later. The last one is the week we are in. */
  back: { count: number; soFar: boolean }[];
}
/** Of the people who joined in one week and let us count them, how many came back in each week after it? */
export async function cohorts(source: Source, today: string, weeks = 8): Promise<Cohort[]> {
  const rows = periods("week", today, weeks);
  return Promise.all(
    rows.map(async (week, row) => {
      const later = rows.slice(row + 1);
      const [size, ...counts] = await Promise.all([
        source.count(label.counted(week)),
        ...later.map((then) => source.count(label.week(then, week))),
      ]);
      return { week, size, back: counts.map((count, i) => ({ count, soFar: i === later.length - 1 })) };
    }),
  );
}

export const FUNNEL: { step: Exclude<Step, "soon">; name: string }[] = [
  { step: "join", name: "Made an account" },
  { step: "save", name: "Saved a place" },
  { step: "plan", name: "Saved a plan" },
  { step: "went", name: "Went on the trip" },
];
/** How far the people of the last few weeks have got, and how many planned within a week of joining. */
export async function funnel(source: Source, today: string, weeks = 8) {
  const joined = periods("week", today, weeks),
    total = async (step: Step) => {
      // The later steps are only known for people we may count, so the first one has to be about the same people.
      const of = (week: string) => (step === "join" ? label.counted(week) : label.step(step, week));
      return (await Promise.all(joined.map((week) => source.count(of(week))))).reduce((a, b) => a + b, 0);
    };
  const [soon, ...reached] = await Promise.all([total("soon"), ...FUNNEL.map((f) => total(f.step))]);
  return { soon, steps: FUNNEL.map((f, i) => ({ ...f, people: reached[i] })) };
}

export interface PlaceRow {
  slug: string;
  name: string;
  thisMonth: number;
  lastMonth: number;
  /** Missing for colleagues who may only see numbers about travellers. */ approved?: number;
}
/** Where plans point, next to how many checked businesses there are to meet them. Busiest first. */
export async function placeRows(source: Source, today: string, businesses: boolean): Promise<PlaceRow[]> {
  const month = monthOf(today),
    rows = await Promise.all(
      PLACES.map(async ({ slug, name }) => {
        const [thisMonth, lastMonth, approved] = await Promise.all([
          source.count(label.place(slug, month)),
          source.count(label.place(slug, addMonths(month, -1))),
          businesses ? source.approvedIn(slug) : undefined,
        ]);
        return { slug, name, thisMonth, lastMonth, approved };
      }),
    ),
    plans = (r: PlaceRow) => r.thisMonth + r.lastMonth;
  return rows.sort((a, b) => plans(b) - plans(a) || a.name.localeCompare(b.name));
}
