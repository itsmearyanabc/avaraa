"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { RequestCard } from "@/components/agencies/agencies-view";
import { Photo } from "@/components/brand/print";
import { Button, ButtonLink } from "@/components/ui/button";
import { Empty, Skeletons } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useUrlState } from "@/hooks/use-url-state";
import { money } from "@/lib/format";
import { useAvara } from "@/store";
import type { BookingDraft } from "@/types";
import { bookingDates, listingHref, STATUS } from "./shared";

function Row({ b }: { b: BookingDraft }) {
  const upsert = useAvara((s) => s.upsertBooking),
    drop = useAvara((s) => s.dropBooking),
    toast = useAvara((s) => s.toast),
    st = STATUS[b.status];
  const cancel = () => {
    upsert({ ...b, status: "cancelled" });
    toast(`${b.title} cancelled`, { label: "Undo", run: () => upsert(b) });
  };
  return (
    <article className="flex flex-wrap items-center gap-x-6 gap-y-3 py-6">
      <div className="photo-img size-24 shrink-0 shadow-[0_0_0_5px_var(--color-paper),0_8px_14px_-5px_rgb(6_38_40/.5)]">
        {b.photo && (
          <Photo id={b.photo} alt="" sizes="96px" className={b.status === "cancelled" ? "grayscale" : undefined} />
        )}
      </div>
      <div className="min-w-[15rem] flex-1">
        <p className={`font-semibold ${st.tone}`}>{st.label}</p>
        <h2 className="h-md text-teal">
          <Link href={listingHref(b)}>{b.title}</Link>
        </h2>
        <p>
          {bookingDates(b)}. {b.sub}
        </p>
        <p className="num font-semibold">{money(b.amount)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {b.status === "draft" && (
          <ButtonLink small href={`/checkout?booking=${b.id}`}>
            Finish
          </ButtonLink>
        )}
        {(b.status === "held-demo" || b.status === "confirmed") && (
          <>
            <ButtonLink small look="paper" href={`/checkout?booking=${b.id}`}>
              Details
            </ButtonLink>
            <Button small look="ghost" onClick={cancel}>
              Cancel
            </Button>
          </>
        )}
        {(b.status === "draft" || b.status === "cancelled") && (
          <button
            type="button"
            className="icon-btn"
            aria-label={`Remove ${b.title}`}
            onClick={() => {
              drop(b.id);
              toast(`${b.title} removed`, { label: "Undo", run: () => upsert(b) });
            }}
          >
            <Trash2 size={19} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </article>
  );
}

export function BookingsView() {
  const [params, set, ready] = useUrlState(),
    hydrated = useAvara((s) => s.hydrated),
    bookings = useAvara((s) => s.bookings),
    quotes = useAvara((s) => s.quotes),
    tab = params.get("tab") === "requests" ? "requests" : "bookings";
  if (!hydrated || !ready)
    return (
      <div className="wrap pt-20 pb-28">
        <Skeletons n={3} className="space-y-5" item="h-32" />
      </div>
    );
  return (
    <div className="wrap max-w-5xl pt-8 pb-24 lg:pt-10 lg:pb-32">
      <Tabs
        label="Bookings"
        value={tab}
        onChange={(t) => set({ tab: t === "requests" ? t : null })}
        listClassName="border-b-2 border-line"
        tabs={[
          { id: "bookings", label: "Stays and events", count: bookings.length },
          { id: "requests", label: "Asked agencies", count: quotes.length },
        ]}
      >
        {(t) =>
          t === "requests" ? (
            quotes.length ? (
              <ul className="divide-y divide-dashed divide-[#c9b988]">
                {quotes.map((r) => (
                  <li key={r.id}>
                    <RequestCard request={r} heading="h2" />
                  </li>
                ))}
              </ul>
            ) : (
              <Empty
                art="road"
                title="You haven't asked anyone yet"
                action={<ButtonLink href="/agencies">See agencies</ButtonLink>}
              >
                Ask a few travel agencies for quotations and they&rsquo;re kept here, ready to compare.
              </Empty>
            )
          ) : bookings.length ? (
            <ul className="divide-y divide-dashed divide-[#c9b988]">
              {bookings.map((b) => (
                <li key={b.id}>
                  <Row b={b} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              art="tent"
              title="Nothing booked"
              action={
                <>
                  <ButtonLink href="/stays">Find a stay</ButtonLink>
                  <ButtonLink look="paper" href="/events">
                    See events
                  </ButtonLink>
                </>
              }
            >
              Pick dates for a stay or tickets for an event, and it shows up here.
            </Empty>
          )
        }
      </Tabs>
    </div>
  );
}
