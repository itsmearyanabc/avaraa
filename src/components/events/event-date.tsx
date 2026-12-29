"use client";
import { CalendarPlus } from "lucide-react";
import { TicketPicker } from "@/components/events/ticket-picker";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks";
import { download } from "@/lib/export";
import { dayLabel, isoDay, parseDay } from "@/lib/format";
import { nextEventDate } from "@/lib/event-date";
import type { AvaraEvent } from "@/types";

/** Demo events move with the calendar, so their date is only worked out in the visitor's browser. */
const useEventDay = (e: AvaraEvent) => (useMounted() ? isoDay(nextEventDate(e)) : null);

export function EventDay({ event }: { event: AvaraEvent }) {
  const day = useEventDay(event);
  return day ? (
    <time dateTime={day}>{dayLabel(parseDay(day), { weekday: "long", day: "numeric", month: "long" })}</time>
  ) : (
    <span className="opacity-60">Working out the date</span>
  );
}
export function Tickets({ event }: { event: AvaraEvent }) {
  const day = useEventDay(event);
  return day ? <TicketPicker event={event} date={day} /> : <div className="skeleton h-52" aria-hidden />;
}
export function AddToCalendar({ event: e, city }: { event: AvaraEvent; city: string }) {
  const day = useEventDay(e);
  const save = () => {
    if (!day) return;
    const late = e.end < e.start ? isoDay(new Date(parseDay(day).getTime() + 864e5 + 36e5)) : day,
      at = (d: string, t: string) => `${d.replace(/-/g, "")}T${t.replace(":", "")}00`,
      now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);
    download(
      `${e.slug}.ics`,
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Avara//Events demo//EN",
        "BEGIN:VEVENT",
        `UID:${e.slug}-${day}@avara.demo`,
        `DTSTAMP:${now}Z`,
        `DTSTART;TZID=Asia/Kolkata:${at(day, e.start)}`,
        `DTEND;TZID=Asia/Kolkata:${at(late, e.end)}`,
        `SUMMARY:${e.title} (sample event)`,
        `LOCATION:${e.venue}\\, ${e.area}\\, ${city}`,
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
      "text/calendar",
    );
  };
  return (
    <Button look="paper" small className="min-h-12" onClick={save}>
      <CalendarPlus size={18} strokeWidth={2.3} aria-hidden /> Add to calendar
    </Button>
  );
}
