import type { Trip } from "@/types";
import { addDays, isoDay, parseDay, plural } from "./format";

export type Stage = Trip["status"];
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Where a kept trip stands today. A trip whose last day has passed counts as completed without anyone marking it. */
export function stageOf(t: Trip, today = new Date()): Stage {
  if (t.status === "draft" || t.status === "completed") return t.status;
  if (!t.startDate) return "saved";
  return addDays(parseDay(t.startDate), t.days.length) <= startOfDay(today) ? "completed" : "upcoming";
}
/** "12 days to go", "Tomorrow", "You're on it". */
export function countdown(t: Trip, today = new Date()) {
  if (!t.startDate) return null;
  const left = Math.round((+parseDay(t.startDate) - +parseDay(isoDay(today))) / 864e5);
  if (left > 1) return `${plural(left, "day")} to go`;
  if (left === 1) return "Tomorrow. Go pack.";
  if (left === 0) return "Today. Finally.";
  return -left < t.days.length ? `Day ${-left + 1}. Put the phone down.` : null;
}
