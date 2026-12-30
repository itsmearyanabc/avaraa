import { describe, expect, test } from "vitest";
import {
  addDays,
  addMonths,
  dayOf,
  daysBetween,
  monthOf,
  stepDoc,
  tripDoc,
  visitDocs,
  weekOf,
} from "../../src/data/labels";

describe("the calendar in India", () => {
  test("a day starts at midnight in India, wherever the phone is", () => {
    expect(dayOf(new Date("2026-12-30T18:29:59Z"))).toBe("2026-12-30");
    expect(dayOf(new Date("2026-12-30T18:30:00Z"))).toBe("2026-12-31");
  });
  test("weeks start on Monday, also across a year", () => {
    expect(weekOf("2026-12-28")).toBe("2026-12-28");
    expect(weekOf("2027-01-03")).toBe("2026-12-28");
    expect(weekOf("2027-01-04")).toBe("2027-01-04");
  });
  test("days and months add up", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(monthOf("2026-12-30")).toBe("2026-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -2)).toBe("2026-11");
  });
});

describe("what a visit writes", () => {
  test("one document each for the day, the week, the month and the last visit", () => {
    expect(visitDocs("2026-12-30", "2026-12-09").map((d) => [d.id, d.labels])).toEqual([
      ["day_2026-12-30", ["day:2026-12-30"]],
      ["week_2026-12-28", ["week:2026-12-28", "week:2026-12-28|2026-12-07"]],
      ["month_2026-12", ["month:2026-12"]],
      ["last", ["counted", "counted|2026-12-07"]],
    ]);
  });
  test("the first plan is 'soon' up to seven days after joining", () => {
    expect(stepDoc("plan", "2026-12-16", "2026-12-09").labels).toContain("soon");
    expect(stepDoc("plan", "2026-12-17", "2026-12-09").labels).not.toContain("soon");
  });
  test("a trip counts as happened in the week it ended, and a place counts once", () => {
    const trip = {
      id: "t1",
      places: ["goa", "gokarna", "goa"],
      start: "2026-12-25",
      nights: 3,
      people: 2,
      with: "Friends",
      happened: false,
    };
    expect(tripDoc(trip, "2026-12-02").labels).toEqual([
      "trip",
      "made:2026-11-30",
      "place:goa|2026-12",
      "place:gokarna|2026-12",
    ]);
    expect(tripDoc({ ...trip, happened: true }, "2026-12-02").labels.at(-1)).toBe("happened:2026-12-28");
  });
});
