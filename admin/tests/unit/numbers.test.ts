/** The sums behind the panel, checked against people small enough to count by hand. */
import { describe, expect, test } from "vitest";
import { stepDoc, visitDocs, type ActivityDoc } from "../../src/data/labels";
import { activePeople, cohorts, funnel, headline, periods } from "../../src/data/metrics";
import { sampleSource } from "../../src/data/sample";
import type { Source } from "../../src/data/types";

/** A source that knows nothing but these people's documents. */
function count(people: ActivityDoc[][]): Source {
  const docs = people.flatMap((p) => [...new Map(p.map((d) => [d.id, d])).values()]);
  return {
    count: async (label: string) => docs.filter((d) => d.labels.includes(label)).length,
    seenSince: async (day: string) => docs.filter((d) => d.seen && d.seen >= day).length,
  } as unknown as Source;
}
const person = (joined: string, ...days: string[]) => [
  stepDoc("join", joined, joined),
  ...days.flatMap((day) => visitDocs(day, joined)),
];
const TODAY = "2026-12-30";
const people = count([
  // Joined on the 8th, back the week after, and yesterday twice (which is once).
  person("2026-12-08", "2026-12-08", "2026-12-15", "2026-12-29", "2026-12-29"),
  // Joined the same week and never came back.
  person("2026-12-10", "2026-12-10"),
  // Joined yesterday.
  person("2026-12-29", "2026-12-29"),
  // Has an account, and said no to being counted.
  [stepDoc("join", "2026-12-29", "2026-12-29")],
]);

describe("active people", () => {
  test("nobody is counted twice, and people who said no aren't counted at all", async () => {
    expect(await headline(people, TODAY)).toMatchObject({
      everyone: 4,
      counted: 3,
      dau: 2,
      wau: 2,
      mau: 3,
      newThisWeek: 2,
      newLastWeek: 0,
    });
  });
  test("stickiness is an average day over the month's people", async () => {
    // Five visits on different person-days in the last thirty full days, three people.
    expect((await headline(people, TODAY)).stickiness).toBeCloseTo(5 / 30 / 3, 6);
    expect((await headline(count([]), TODAY)).stickiness).toBeNull();
  });
  test("the last period is marked as still running", async () => {
    const days = await activePeople(people, TODAY, "day");
    expect(days).toHaveLength(30);
    expect(days.at(-1)).toEqual({ key: TODAY, value: 0, soFar: true });
    expect(days.at(-2)).toEqual({ key: "2026-12-29", value: 2, soFar: false });
  });
  test("periods end with the one we are in", () => {
    expect(periods("day", TODAY, 2)).toEqual(["2026-12-29", "2026-12-30"]);
    expect(periods("week", TODAY, 2)).toEqual(["2026-12-21", "2026-12-28"]);
    expect(periods("month", "2027-01-31", 3)).toEqual(["2026-11", "2026-12", "2027-01"]);
  });
});

test("who came back is measured against the people who could have been seen", async () => {
  const rows = await cohorts(people, TODAY, 4),
    seventh = rows.find((r) => r.week === "2026-12-07")!;
  expect(seventh.size).toBe(2);
  expect(seventh.back.map((b) => b.count)).toEqual([1, 0, 1]);
  expect(seventh.back.map((b) => b.soFar)).toEqual([false, false, true]);
  // Two joined this week, and only one of them may be counted.
  expect(rows.at(-1)).toMatchObject({ week: "2026-12-28", size: 1, back: [] });
});

test("the invented people hang together", async () => {
  const sample = sampleSource(new Date("2026-12-30T18:20:00+05:30"), undefined, 0),
    h = await headline(sample, TODAY),
    { steps, soon } = await funnel(sample, TODAY);
  expect(h.dau).toBeLessThanOrEqual(h.wau);
  expect(h.wau).toBeLessThanOrEqual(h.mau);
  expect(h.mau).toBeLessThanOrEqual(h.counted);
  expect(h.counted).toBeLessThan(h.everyone);
  // Nobody can get further than the step before it: a trip needs a plan. Saving a place first is optional.
  expect(steps[3].people).toBeLessThanOrEqual(steps[2].people);
  expect(soon).toBeLessThanOrEqual(steps[2].people);
  for (const s of steps) expect(s.people).toBeLessThanOrEqual(steps[0].people);
});
