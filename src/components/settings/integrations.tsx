import Link from "next/link";
import { CalendarDays, MapPinned, MessageCircle, Ticket } from "lucide-react";
import { DemoTag } from "@/components/ui/feedback";

const LIST = [
  {
    icon: CalendarDays,
    name: "Calendar",
    would: "Put trips straight into your calendar and spot free weekends.",
    reads: "Event times only, never titles or guests.",
    today: (
      <>
        Open a trip, choose <strong>Export</strong>, and add the calendar file yourself.
      </>
    ),
  },
  {
    icon: MapPinned,
    name: "Maps",
    would: "Send a day's stops to your maps app with the route drawn in.",
    reads: "Nothing. It only sends places out.",
    today: (
      <>
        Every stop on a trip has a <strong>Directions</strong> link that opens in Google Maps.
      </>
    ),
  },
  {
    icon: MessageCircle,
    name: "Messages",
    would: "Share a plan with the group and collect votes.",
    reads: "Nothing from your chats.",
    today: (
      <>
        Share a trip as a link or copy it as text.{" "}
        <Link href="/my-trips" className="link font-semibold">
          See your trips
        </Link>
        .
      </>
    ),
  },
  {
    icon: Ticket,
    name: "Booking emails",
    would: "Read train, flight and hotel confirmations and slot them into the right day.",
    reads: "Only the emails you forward.",
    today: (
      <>
        Type them in with <strong>Add something</strong> under any day of a trip.
      </>
    ),
  },
];

/** Nothing here is connected, so nothing pretends to be. Each row says what would be shared, and what works already. */
export function Integrations() {
  return (
    <section aria-labelledby="accounts">
      <h2 id="accounts" className="h-md text-teal">
        Connected accounts
      </h2>
      <DemoTag className="mt-2">None of these can be connected yet. They need Avara&rsquo;s backend.</DemoTag>
      <ul className="mt-3 divide-y divide-dashed divide-[#c9b988]">
        {LIST.map(({ icon: I, name, would, reads, today }) => (
          <li key={name} className="flex gap-5 py-6">
            <span
              className="grid size-12 shrink-0 place-items-center bg-sky text-teal"
              style={{ borderRadius: "10px 14px 9px 15px" }}
            >
              <I size={23} strokeWidth={2.1} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="text-lg font-bold">{name}</h3>
                <p className="font-semibold text-ink-soft">Not connected</p>
              </div>
              <p>{would}</p>
              <dl className="mt-2.5 space-y-1.5 text-[0.9375rem]">
                <div>
                  <dt className="inline font-bold">Would read: </dt>
                  <dd className="inline text-ink-soft">{reads}</dd>
                </div>
                <div>
                  <dt className="inline font-bold">Works today: </dt>
                  <dd className="inline">{today}</dd>
                </div>
              </dl>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
