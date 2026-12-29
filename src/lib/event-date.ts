import { addDays } from "./format";

/** Today's date in India, wherever the server or the visitor happens to be. */
export function indiaToday() {
  const [year, month, day] = new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    .split("-")
    .map(Number);
  return new Date(year, month - 1, day);
}

/** Demo events repeat weekly. Resolve the next date for one, relative to today. */
export const nextEventDate = (e: { weekday: number; weekOffset: number }, today = indiaToday()) =>
  addDays(today, ((e.weekday - today.getDay() + 7) % 7) + e.weekOffset * 7);
