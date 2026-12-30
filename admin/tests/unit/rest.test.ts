import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { businessDue, countdown, isUrgent, reportDue } from "../../src/data/deadlines";
import { MOOD_IDS } from "../../src/data/moods";
import { PLACES } from "../../src/data/places";
import type { Business, Report } from "../../src/data/types";
import { scale } from "../../src/ui/charts";
import { ago, percent, plural, rupees } from "../../src/ui/format";

const NOW = new Date("2026-12-30T12:00:00+05:30"),
  hours = (n: number) => new Date(NOW.getTime() + n * 3_600_000);
const report = (more: Partial<Report>): Report => ({
  id: "r",
  kind: "Something else",
  details: "",
  contact: "",
  status: "new",
  sent: hours(-10),
  answered: null,
  closed: null,
  ...more,
});

describe("deadlines", () => {
  test("48 hours to answer, then a month to settle, then nothing", () => {
    expect(reportDue(report({}), NOW)).toEqual({ what: "Answer them", at: hours(38), late: false });
    expect(reportDue(report({ sent: hours(-49) }), NOW)?.late).toBe(true);
    expect(reportDue(report({ answered: hours(-9) }), NOW)).toMatchObject({
      what: "Settle it",
      at: hours(24 * 30 - 10),
    });
    expect(reportDue(report({ status: "closed", closed: NOW }), NOW)).toBeNull();
  });
  test("a waiting business has three days, and a decided one has none", () => {
    const business = { status: "waiting", sent: hours(-77) } as Business;
    expect(countdown(businessDue(business, NOW)!, NOW)).toBe("5 hours late");
    expect(businessDue({ ...business, status: "approved" }, NOW)).toBeNull();
  });
  test("someone who felt unsafe always goes first, until it is closed", () => {
    // These are the words the website's own form uses.
    const kinds = readFileSync("../src/data/safety.ts", "utf8");
    const unsafe = kinds.match(/[^"'`]*unsafe[^"'`]*/i)?.[0];
    expect(unsafe).toBeTruthy();
    expect(isUrgent(report({ kind: unsafe }))).toBe(true);
    expect(isUrgent(report({ kind: unsafe, status: "closed" }))).toBe(false);
    expect(isUrgent(report({}))).toBe(false);
  });
});

test("places and moods are the website's own", () => {
  const site = readFileSync("../src/data/destinations.ts", "utf8"),
    moods = readFileSync("../src/data/moods.ts", "utf8");
  for (const { slug, name } of PLACES) {
    expect(site).toContain(`slug: "${slug}"`);
    expect(site).toContain(`name: "${name}"`);
  }
  expect(PLACES).toHaveLength(site.match(/^ {4}slug: "/gm)!.length);
  expect(MOOD_IDS).toEqual([...moods.matchAll(/^ {4}id: "(\w+)"/gm)].map((m) => m[1]));
});

test("every sorted or filtered question has its index", () => {
  const { indexes, fieldOverrides } = JSON.parse(readFileSync("../firestore.indexes.json", "utf8"));
  expect(indexes.map((i: { collectionGroup: string }) => i.collectionGroup)).toEqual(["history"]);
  const activity = fieldOverrides.filter((f: { collectionGroup: string }) => f.collectionGroup === "activity");
  expect(activity.map((f: { fieldPath: string }) => f.fieldPath)).toEqual(["labels", "seen"]);
});

test("chart scales start at zero, use round steps and reach the highest column", () => {
  for (const top of [0, 1, 3, 4, 5, 9, 17, 43, 58, 99, 101, 435, 12_345]) {
    const ticks = scale(top);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)!).toBeGreaterThanOrEqual(top);
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.length).toBeLessThanOrEqual(6);
    expect(ticks.every(Number.isInteger)).toBe(true);
    expect(new Set(ticks).size).toBe(ticks.length);
  }
  expect(scale(43)).toEqual([0, 20, 40, 60]);
});

test("numbers and times are written the Indian way", () => {
  expect(rupees(1234567)).toBe("\u20b912,34,567");
  expect(percent(1, 3)).toBe("33%");
  expect(percent(1, 0)).toBe("\u2013");
  expect(plural(1, "person", "people")).toBe("1 person");
  expect(plural(1200, "person", "people")).toBe("1,200 people");
  expect(ago(hours(-3), NOW)).toBe("3 hours ago");
  expect(ago(hours(-24 * 40), NOW)).toBe("20 Nov 2026");
});
