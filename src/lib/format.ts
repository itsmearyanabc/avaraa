import type { INR, Provenance } from "@/types";
const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const inr = (n: INR) => (n === 0 ? "Free" : `₹${nf.format(Math.round(n))}`);
export const money = (n: INR) => `${n < 0 ? "−" : ""}₹${nf.format(Math.abs(Math.round(n)))}`;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const hours = (h: number) =>
  h < 1 ? `${Math.round(h * 60)} min` : `${String(h).replace(".5", "½").replace(/^0½/, "½")} hr${h === 1 ? "" : "s"}`;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const uid = (p = "id") => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
/** A name to use until someone gives theirs: "asha.k@example.com" becomes "Asha". */
export const nameFrom = (email: string) => {
  const n =
    email
      .split("@")[0]
      .split(/[._\-+\d]/)
      .find(Boolean) ?? "Traveller";
  return n[0].toUpperCase() + n.slice(1);
};
export const listOf = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);

/** Parse yyyy-mm-dd as a local date so it never shifts across time zones. */
export const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dayLabel = (
  d: Date,
  o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
) => d.toLocaleDateString("en-IN", o);
/** "Sun 10 to Tue 12 Jan". Names both months when the days fall in different ones. */
export const dayRange = (a: Date, b: Date) => {
  if (isoDay(a) === isoDay(b)) return dayLabel(a);
  const part = (d: Date, month: boolean) =>
    `${dayLabel(d, { weekday: "short" })} ${d.getDate()}${month ? ` ${dayLabel(d, { month: "short" })}` : ""}`;
  return `${part(a, a.getMonth() !== b.getMonth())} to ${part(b, true)}`;
};
/** Language tag for text that may be in Hindi, so screen readers switch voice. */
export const scriptOf = (s: string) => (/[\u0900-\u097f]/.test(s) ? "hi" : undefined);
/** Trims a label to fit, ending on a whole word. */
export const shorten = (s: string, max: number) =>
  s.length <= max
    ? s
    : `${s
        .slice(0, max + 1)
        .replace(/\s+\S*$/, "")
        .replace(/[\s,;:.-]+$|\s+(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/gi, "")}…`;

/** Sample content, not a real listing, plan or check. Screens label it wherever it appears. */
export const isSample = (record: { provenance: Provenance }) => record.provenance === "demo";
