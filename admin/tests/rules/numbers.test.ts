/**
 * Loads the invented people into a real database and asks it for every number the panel shows. The answers have to
 * match the ones worked out straight from the list of people.
 */
import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { afterAll, beforeAll, expect, test } from "vitest";
import { dayOf } from "../../src/data/labels";
import {
  activePeople,
  cohorts,
  funnel,
  headline,
  newPeople,
  placeRows,
  tripsThatHappened,
} from "../../src/data/metrics";
import { sampleSource } from "../../src/data/sample";
import type { Source } from "../../src/data/types";
import { panel, put, seed, start, world } from "./setup";

const NOW = new Date("2026-12-30T18:20:00+05:30"),
  TODAY = dayOf(NOW),
  WEEKS = [3, 5, 4, 7, 6, 9, 8, 12, 10, 14, 13, 17];
let env: RulesTestEnvironment, live: Source;
const sample = sampleSource(NOW, WEEKS, 0);

beforeAll(async () => {
  env = await start("demo-numbers");
  await env.clearFirestore();
  await put(env, { "admins/owner": world()["admins/owner" as keyof ReturnType<typeof world>] });
  await seed(env, NOW, WEEKS);
  live = panel(env, "owner");
});
afterAll(() => env.cleanup());

const questions: Record<string, (s: Source) => Promise<unknown>> = {
  "the headline numbers": (s) => headline(s, TODAY),
  "daily active people": (s) => activePeople(s, TODAY, "day"),
  "weekly active people": (s) => activePeople(s, TODAY, "week"),
  "monthly active people": (s) => activePeople(s, TODAY, "month"),
  "new people": (s) => newPeople(s, TODAY),
  "trips that happened": (s) => tripsThatHappened(s, TODAY),
  "who came back": (s) => cohorts(s, TODAY),
  "from joining to going": (s) => funnel(s, TODAY),
  "places and checked businesses": (s) => placeRows(s, TODAY, true),
};
for (const [name, ask] of Object.entries(questions))
  test(`the database agrees on ${name}`, async () => {
    const [real, expected] = await Promise.all([ask(live), ask(sample)]);
    expect(real).toEqual(expected);
  });
test("one person's page says the same", async () => {
  expect(await live.person("sample-0007")).toEqual(await sample.person("sample-0007"));
  const [real, expected] = await Promise.all([live.footprint("sample-0007"), sample.footprint("sample-0007")]);
  expect(real).toEqual(expected);
  expect(real.days.length).toBeGreaterThan(0);
});
