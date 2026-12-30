const inIndia = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options });
  return (at: Date) => f.format(at);
};
export const fullDate = inIndia({ weekday: "long", day: "numeric", month: "long" });
export const shortDate = inIndia({ day: "numeric", month: "short", year: "numeric" });
export const clock = inIndia({ hour: "numeric", minute: "2-digit" });
/** A plain day such as "2026-12-30", which has no time zone of its own. */
const plain = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...options });
  return (day: string) => f.format(new Date(`${day.length === 7 ? `${day}-01` : day}T00:00:00Z`));
};
export const dayMonth = plain({ day: "numeric", month: "short" });
export const weekdayDate = plain({ weekday: "short", day: "numeric", month: "short" });
export const monthYear = plain({ month: "short", year: "numeric" });
export const longDay = plain({ day: "numeric", month: "long", year: "numeric" });

const whole = new Intl.NumberFormat("en-IN"),
  share = new Intl.NumberFormat("en-IN", { style: "percent", maximumFractionDigits: 0 });
export const number = (n: number) => whole.format(n);
export const percent = (part: number, of: number) => (of ? share.format(part / of) : "\u2013");
export const rupees = (n: number) => `\u20b9${whole.format(n)}`;
export const plural = (n: number, one: string, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`;

/** "Just now", "5 hours ago", "12 Dec 2026". */
export function ago(at: Date, now = new Date()) {
  const minutes = Math.round((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 2) return "Just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (minutes < 60 * 24) return `${plural(Math.round(minutes / 60), "hour")} ago`;
  if (minutes < 60 * 24 * 14) return `${plural(Math.round(minutes / 1440), "day")} ago`;
  return shortDate(at);
}
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");
