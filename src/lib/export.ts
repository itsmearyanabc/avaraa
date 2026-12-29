import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import type { Trip } from "@/types";
import { computeBudget } from "./budget";
import { addDays, dayLabel, hours, inr, money, parseDay } from "./format";

const place = (s: string) => destinationBySlug(s)!.name;
const SLOT = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" };

/** The whole plan as plain text, for a group chat. */
export function tripText(t: Trip) {
  const b = computeBudget(t),
    start = t.startDate ? parseDay(t.startDate) : null;
  const days = t.days.map((d, i) =>
    [
      `Day ${i + 1}${start ? ` (${dayLabel(addDays(start, i))})` : ""}: ${d.title}, ${place(d.destination)}`,
      ...d.items.map(
        (x) => `- ${SLOT[x.slot]}: ${x.title} (${hours(x.hours)}${x.kind === "transit" ? "" : `, ${inr(x.cost)}`})`,
      ),
    ].join("\n"),
  );
  return [
    t.title,
    `From ${cityById(t.from).name}, for ${t.travellers === 1 ? "one" : t.travellers}`,
    "",
    days.join("\n\n"),
    "",
    `Roughly ${money(b.total)} in all${t.travellers > 1 ? `, ${money(b.perPerson)} each` : ""}. Estimates, not live prices.`,
    "Planned with Avara",
  ].join("\n");
}

const pad = (n: number) => String(n).padStart(2, "0"),
  stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
/** Calendar lines may be at most 75 bytes, so long ones continue on the next line after a space. */
function fold(line: string) {
  const enc = new TextEncoder(),
    out: string[] = [];
  let cur = "",
    size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) {
      out.push(cur);
      cur = " ";
      size = 1;
    }
    cur += ch;
    size += n;
  }
  return [...out, cur].join("\r\n");
}
/** An .ics file with one all-day entry per day. Needs a start date. */
export function tripCalendar(t: Trip) {
  if (!t.startDate) return null;
  const start = parseDay(t.startDate),
    now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = t.days.flatMap((d, i) => [
    "BEGIN:VEVENT",
    `UID:${d.id}@avara.demo`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${stamp(addDays(start, i))}`,
    `DTEND;VALUE=DATE:${stamp(addDays(start, i + 1))}`,
    `SUMMARY:${escape(`${place(d.destination)}, day ${i + 1}: ${d.title}`)}`,
    `LOCATION:${escape(`${place(d.destination)}, India`)}`,
    `DESCRIPTION:${escape(d.items.map((x) => `${SLOT[x.slot]}: ${x.title} (${hours(x.hours)})`).join("\n"))}`,
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Avara//Trip planner demo//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const fileName = (t: Trip, ext: string) =>
  `${
    t.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "trip"
  }.${ext}`;
