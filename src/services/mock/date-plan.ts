import { dinners, endings, fallbackOpeners, openers, titles, type Idea } from "@/data/dates";
import { nearby } from "@/data/nearby";
import type { NearbyExperience, Slot } from "@/types";
import type { DatePlan, DatePlanInput, DateStep } from "../types";

const START = { afternoon: 15, evening: 17.5, night: 19 };
/** Parts of the day a first stop can belong to, best first. */
const SLOTS: Record<DatePlanInput["time"], Slot[]> = {
  afternoon: ["afternoon", "evening"],
  evening: ["evening", "afternoon"],
  night: ["night", "evening"],
};
const r10 = (n: number) => Math.round(n / 10) * 10;
const clock = (h: number) => {
  const hh = Math.floor(h) % 24,
    m = Math.round((h % 1) * 60);
  return `${((hh + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""} ${hh >= 12 ? "pm" : "am"}`;
};

/** Three parts: something to do, something to eat, a reason not to go home yet. The total never passes the budget. */
export function planDate(i: DatePlanInput): DatePlan {
  const turn = i.turn ?? { start: 0, food: 0, end: 0 },
    pick = <T>(list: T[], n: number) => list[n % list.length];
  const travel = r10(
    i.transport === "walk"
      ? 0
      : i.transport === "auto"
        ? Math.min(300, i.budget * 0.12)
        : Math.min(700, i.budget * 0.2),
  );

  const want = openers[i.vibe],
    likes = i.likes ?? [],
    score = (n: NearbyExperience) =>
      n.interests.reduce((s, x) => s + (want.includes(x) ? 1 : 0) + (likes.includes(x) ? 2 : 0), 0) +
      (n.slot === SLOTS[i.time][0] ? 0.5 : 0);
  const pool = nearby
    .filter((n) => n.city === i.city && n.hours <= 3 && n.cost * 2 <= i.budget * 0.45 && SLOTS[i.time].includes(n.slot))
    .sort((a, b) => score(b) - score(a))
    .slice(0, 5);

  let t = START[i.time],
    left = i.budget - travel;
  const steps: DateStep[] = [],
    add = (part: DateStep["part"], idea: { title: string; note: string; area?: string }, cost: number, h: number) => {
      const c = r10(Math.max(0, cost));
      steps.push({ part, time: clock(t), title: idea.title, note: idea.note, area: idea.area, cost: c });
      t += h;
      left -= c;
    };
  const priced = (x: Idea) => Math.min(left * x.share, x.cap);

  if (pool.length) {
    const first = pick(pool, turn.start);
    add("start", first, first.cost * 2, Math.min(first.hours, 2) + 0.25);
  } else {
    const first = pick(fallbackOpeners, turn.start);
    add("start", first, priced(first), 1.25);
  }
  // A shared thali is a better idea than a "corner table" when there is not much money left.
  const menu = dinners[i.food].filter((x) => left >= 1400 || x.cap <= 1800),
    food = pick(menu.length ? menu : dinners[i.food], turn.food);
  add("food", food, priced(food), 1.75);
  const end = pick(endings[i.vibe], turn.end);
  add("end", end, priced(end), 1);

  return {
    id: `date-${i.city}-${i.vibe}-${turn.start}${turn.food}${turn.end}`,
    title: titles[i.vibe],
    steps,
    travel,
    total: steps.reduce((s, x) => s + x.cost, 0) + travel,
    budget: i.budget,
  };
}
