"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MotionConfig } from "motion/react";
import {
  CalendarPlus,
  Check,
  Copy,
  Download,
  FileText,
  ImageIcon,
  Pencil,
  Printer,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { Unreachable } from "@/components/account/sync-note";
import { Edge } from "@/components/brand/art";
import { BudgetCard } from "@/components/planner/budget-card";
import { Days } from "@/components/planner/day-timeline";
import { AddThing, TripSettings } from "@/components/planner/trip-dialogs";
import { SaveTrip } from "@/components/planner/journal";
import { TripMap } from "@/components/planner/trip-map";
import { ShareCard } from "@/components/travels/share-card";
import { tripSubject } from "@/components/travels/subjects";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DemoTag, Empty } from "@/components/ui/feedback";
import { Menu } from "@/components/ui/menu";
import { useArrival, useMe } from "@/hooks/use-account";
import { useTripEditor } from "@/hooks/use-trip-editor";
import { useUrlState } from "@/hooks/use-url-state";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { download, fileName, tripCalendar, tripText } from "@/lib/export";
import { cx, isSample, uid } from "@/lib/format";
import { editTrip } from "@/lib/planner/edit";
import type { Subject } from "@/lib/share-card";
import { tripHref } from "@/lib/site";
import { stageOf } from "@/lib/trip-stage";
import { useAvara } from "@/store";
import type { ItineraryDay } from "@/types";
import { PackingList } from "./packing-list";
import { ShareDialog } from "./share-dialog";
import { TripCover, TripStops } from "./trip-parts";

const TILT = [-1.2, 0.9, -0.6, 1.3],
  NOTE = ["bg-sun", "bg-paper", "bg-[#c5f0e8]", "bg-[#ffd2c2]"];

/** For static hosting, where every trip shares one page: /trips/view?id=... */
export function TripFromAddress() {
  const [params, , ready] = useUrlState(),
    id = params.get("id") ?? "";
  return <TripView key={id} id={ready ? id : null} />;
}

/** `id` is null until the address has been read. */
export function TripView({ id }: { id: string | null }) {
  const hydrated = useAvara((s) => s.hydrated),
    trip = useAvara((s) => s.trips.find((t) => t.id === id)),
    toast = useAvara((s) => s.toast),
    duplicate = useAvara((s) => s.duplicateTrip),
    remove = useAvara((s) => s.deleteTrip),
    live = useMe()?.provenance === "live",
    arrival = useArrival();
  const edit = useTripEditor(id ?? ""),
    router = useRouter();
  const [editing, setEditing] = useState(false),
    [share, setShare] = useState(false),
    [card, setCard] = useState<Subject | null>(null),
    [settings, setSettings] = useState(false),
    [adding, setAdding] = useState<ItineraryDay | null>(null),
    [sure, setSure] = useState(false),
    [note, setNote] = useState("");

  if (!hydrated || id === null || (!trip && arrival === "coming"))
    return (
      <div aria-busy="true">
        <span className="sr-only" role="status">
          Opening your trip
        </span>
        <div className="skeleton h-[28rem]" />
        <div className="wrap grid gap-8 py-20 lg:grid-cols-[1fr_21rem]">
          <div className="skeleton h-96" />
          <div className="skeleton h-72" />
        </div>
      </div>
    );
  if (!trip && arrival === "failed") return <Unreachable what="this trip" />;
  if (!trip) {
    const elsewhere = HAS_ACCOUNTS && !live;
    return (
      <Empty
        heading="h1"
        art="compass"
        className="py-28"
        title={live ? "That trip isn't in your account" : "That trip isn't on this device"}
        action={
          <>
            {elsewhere && (
              <ButtonLink href={`/sign-in?next=${encodeURIComponent(tripHref(id))}`}>Sign in to look for it</ButtonLink>
            )}
            <ButtonLink look={elsewhere ? "paper" : "primary"} href="/my-trips">
              My trips
            </ButtonLink>
            {!elsewhere && (
              <ButtonLink look="paper" href="/plan">
                Plan a new one
              </ButtonLink>
            )}
          </>
        }
      >
        {live
          ? "It may have been deleted on another device. "
          : elsewhere
            ? "If it's in your account, it'll be here once you sign in. "
            : "Trips are kept in the browser that made them. "}
        {live || elsewhere ? "If somebody sent you this address, ask them" : "Ask whoever sent this"} to use Share,
        which puts the whole plan in the link.
      </Empty>
    );
  }

  const calendar = () => {
    const ics = tripCalendar(trip);
    if (ics) {
      download(fileName(trip, "ics"), ics, "text/calendar");
      toast("Calendar file downloaded");
    } else {
      setSettings(true);
      toast("Add a start date first, then export the calendar");
    }
  };
  const addNote = () => {
    const text = note.trim();
    if (!text) return;
    edit((t) => ({ ...t, notes: [{ id: uid("n"), text, at: new Date().toISOString() }, ...t.notes] }));
    setNote("");
  };
  const done = stageOf(trip) === "completed",
    // Added afterwards, with nothing planned in it. A budget and a packing list would be guesses about the past.
    blank = done && !trip.days.some((d) => d.items.length);

  return (
    <MotionConfig reducedMotion="user">
      <TripCover trip={trip} />
      <section className="grain relative bg-ivory pt-20 pb-20 lg:pb-28">
        <Edge colour="ivory" />
        <div className="wrap">
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <ButtonLink small href={`/plan?trip=${trip.id}`}>
              <Pencil size={17} strokeWidth={2.4} aria-hidden /> Edit with Avara
            </ButtonLink>
            {trip.status === "draft" && <SaveTrip trip={trip} small className="btn-teal" />}
            <Button small look="paper" onClick={() => setShare(true)}>
              <Share2 size={17} strokeWidth={2.4} aria-hidden /> Share
            </Button>
            {done && (
              <Button small look="paper" onClick={() => setCard(tripSubject(trip))}>
                <ImageIcon size={17} strokeWidth={2.4} aria-hidden /> Make a card
              </Button>
            )}
            <Menu
              label="Export"
              icon={<Download size={17} strokeWidth={2.4} aria-hidden />}
              actions={[
                {
                  label: "Print or save as PDF",
                  icon: <Printer size={19} aria-hidden />,
                  run: () => {
                    setEditing(false);
                    setTimeout(() => window.print(), 80);
                  },
                },
                {
                  label: "Add to calendar",
                  hint: "Downloads an .ics file",
                  icon: <CalendarPlus size={19} aria-hidden />,
                  run: calendar,
                },
                {
                  label: "Text file",
                  icon: <FileText size={19} aria-hidden />,
                  run: () => download(fileName(trip, "txt"), tripText(trip), "text/plain"),
                },
              ]}
            />
            <Menu
              label="More"
              actions={[
                { label: "Dates and people", icon: <Pencil size={19} aria-hidden />, run: () => setSettings(true) },
                {
                  label: "Make a copy",
                  icon: <Copy size={19} aria-hidden />,
                  run: () => {
                    const n = duplicate(trip.id);
                    if (n) {
                      router.push(tripHref(n));
                      toast("Copied. This one is the copy.");
                    }
                  },
                },
                {
                  label: done ? "Not done yet" : "Mark as completed",
                  icon: <Check size={19} aria-hidden />,
                  run: () =>
                    edit(
                      (t) => ({
                        ...t,
                        status: t.status === "completed" ? (t.startDate ? "upcoming" : "saved") : "completed",
                      }),
                      done ? "Back on the list" : "Welcome back. Moved to completed.",
                    ),
                },
                {
                  label: "Delete trip",
                  icon: <Trash2 size={19} aria-hidden />,
                  danger: true,
                  run: () => setSure(true),
                },
              ]}
            />
          </div>

          <div className="mt-12 grid items-start gap-x-14 gap-y-12 print:mt-14 print:gap-y-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div>
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
                <h2 className="h-lg text-teal">Day by day</h2>
                <button
                  type="button"
                  className="slip print:hidden"
                  aria-pressed={editing}
                  onClick={() => setEditing(!editing)}
                >
                  <Pencil size={16} strokeWidth={2.4} aria-hidden /> {editing ? "Finish editing" : "Edit days"}
                </button>
              </div>
              <Days
                trip={trip}
                edit={editing ? edit : undefined}
                onAdd={setAdding}
                className={cx(
                  "space-y-12 print:space-y-6",
                  editing && "bg-paper p-4 shadow-[0_0_0_2px_var(--color-lime)] sm:p-6",
                )}
              />
              {editing && (
                <Button look="paper" className="mt-6" onClick={() => edit((t) => editTrip.addDay(t), "Added a day")}>
                  Add a day
                </Button>
              )}
            </div>
            <aside aria-label="Route and budget" className="space-y-6 lg:sticky lg:top-28">
              <section className="sheet relative p-5 print:hidden">
                <h2 className="h-md mb-3 text-teal">The route</h2>
                <TripMap trip={trip} />
              </section>
              {!blank && (
                <section className="sheet relative break-inside-avoid-page p-5 print:px-0">
                  <h2 className="h-md mb-3 text-teal">What it comes to</h2>
                  <BudgetCard trip={trip} />
                </section>
              )}
            </aside>
          </div>
        </div>
      </section>

      {!blank && (
        <section className="grain relative bg-sand pt-10 pb-20 lg:pt-14 lg:pb-28 print:hidden">
          <Edge colour="sand" />
          <div className="wrap">
            <h2 className="h-lg text-teal">Where you&rsquo;ll sleep</h2>
            <p className="mt-2 mb-7 max-w-2xl">
              Nothing is booked. These are sample stays that match the comfort level you chose.
            </p>
            <TripStops trip={trip} />
          </div>
        </section>
      )}

      <section className="grain relative bg-ivory pt-10 pb-20 lg:pt-14 lg:pb-28">
        <Edge colour="ivory" flip />
        <div className="wrap">
          {!blank && (
            <div className="print:hidden">
              <h2 className="h-lg mb-7 text-teal">Pack a little</h2>
              <PackingList
                trip={trip}
                onToggle={(p) =>
                  edit((t) => ({
                    ...t,
                    packed: t.packed.includes(p) ? t.packed.filter((x) => x !== p) : [...t.packed, p],
                  }))
                }
              />
            </div>
          )}
          <h2 className={cx("h-lg text-teal print:mt-0", !blank && "mt-16", !trip.notes.length && "print:hidden")}>
            Notes to self
          </h2>
          <form
            className="mt-5 flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-end print:hidden"
            onSubmit={(e) => {
              e.preventDefault();
              addNote();
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Add a note</span>
              <textarea
                rows={2}
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="field resize-none [field-sizing:content]"
                placeholder="PNR, the name of that café, who owes whom..."
              />
            </label>
            <Button type="submit" look="teal" disabled={!note.trim()}>
              Add note
            </Button>
          </form>
          {trip.notes.length > 0 ? (
            <ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {trip.notes.map((n, i) => (
                <li
                  key={n.id}
                  className={cx(
                    "a-drop relative px-5 pt-4 pb-5 shadow-[0_10px_18px_-12px_rgb(6_38_40/.55)]",
                    NOTE[i % NOTE.length],
                  )}
                  style={{ rotate: `${TILT[i % TILT.length]}deg` }}
                >
                  <p className="hand pr-8 text-xl/snug break-words whitespace-pre-line text-teal">{n.text}</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    {new Date(n.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </p>
                  <button
                    type="button"
                    className="icon-btn absolute! top-1 right-1 print:hidden"
                    aria-label={`Delete note: ${n.text.slice(0, 40)}`}
                    onClick={() => edit((t) => ({ ...t, notes: t.notes.filter((x) => x.id !== n.id) }), "Note deleted")}
                  >
                    <X size={18} strokeWidth={2.4} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hand mt-5 text-xl text-ink-soft print:hidden">Nothing written down yet.</p>
          )}
          {isSample(trip) && (
            <DemoTag className="mt-12 print:mt-6">Demo plan. Costs are estimates and nothing here is booked.</DemoTag>
          )}
        </div>
      </section>

      <ShareDialog trip={trip} open={share} onClose={() => setShare(false)} />
      <ShareCard subject={card} onClose={() => setCard(null)} />
      <TripSettings trip={trip} edit={edit} open={settings} onClose={() => setSettings(false)} />
      <AddThing trip={trip} day={adding} edit={edit} onClose={() => setAdding(null)} />
      <Dialog open={sure} onClose={() => setSure(false)} title="Delete this trip?">
        <p>
          {trip.title} will be removed from {live ? "your account and every device you use" : "this device"}, with its
          notes and packing list. This can&rsquo;t be undone.
        </p>
        <div className="mt-6 flex gap-3">
          <Button
            look="teal"
            onClick={() => {
              remove(trip.id);
              toast("Trip deleted");
              router.push("/my-trips");
            }}
          >
            Delete it
          </Button>
          <Button look="ghost" onClick={() => setSure(false)}>
            Keep it
          </Button>
        </div>
      </Dialog>
    </MotionConfig>
  );
}
