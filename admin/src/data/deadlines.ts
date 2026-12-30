/**
 * India's e-commerce rules give a complaint two clocks: say you have received it within 48 hours, and settle it
 * within a month. The panel puts whichever comes next in front of people.
 * Consumer Protection (E-Commerce) Rules, 2020, rule 4(5).
 */
import type { Business, Report } from "./types";

const HOUR = 3_600_000,
  DAY = 24 * HOUR;
/** Our own promise to businesses, not the law's. */
export const CHECK_WITHIN_DAYS = 3;

export interface Due {
  what: string;
  at: Date;
  late: boolean;
}
export function reportDue(r: Report, now: Date): Due | null {
  if (r.closed) return null;
  const at = r.answered ? new Date(r.sent.getTime() + 30 * DAY) : new Date(r.sent.getTime() + 48 * HOUR);
  return { what: r.answered ? "Settle it" : "Answer them", at, late: at < now };
}
export function businessDue(b: Business, now: Date): Due | null {
  if (b.status !== "waiting") return null;
  const at = new Date(b.sent.getTime() + CHECK_WITHIN_DAYS * DAY);
  return { what: "Finish the checks", at, late: at < now };
}
/** Anyone who felt unsafe goes to the top, whatever the clock says. */
export const isUrgent = (r: Report) => r.status !== "closed" && /unsafe/i.test(r.kind);

/** "7 hours", "3 days": the bigger half of the time between two moments. */
export function span(from: Date, to: Date) {
  const ms = Math.abs(to.getTime() - from.getTime()),
    say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (ms < HOUR) return say(Math.max(1, Math.round(ms / 60_000)), "minute");
  if (ms < 48 * HOUR) return say(Math.round(ms / HOUR), "hour");
  return say(Math.round(ms / DAY), "day");
}
export const countdown = (due: Due, now: Date) => (due.late ? `${span(now, due.at)} late` : `in ${span(now, due.at)}`);
