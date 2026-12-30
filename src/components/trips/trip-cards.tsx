"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarX2, Copy, Ellipsis, PencilLine, Trash2 } from "lucide-react";
import { Tape } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { tripDates } from "@/components/planner/journal";
import { ButtonLink } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { packingFor } from "@/data/packing";
import { computeBudget } from "@/lib/budget";
import { cx, dayLabel, money, parseDay, plural } from "@/lib/format";
import { tripHref } from "@/lib/site";
import { countdown, stageOf } from "@/lib/trip-stage";
import { useAvara } from "@/store";
import type { Outing, Trip } from "@/types";

const cover = (t: Trip) => destinationBySlug(t.destinations[0])!.photos[0];
const things = (t: Trip) => t.days.reduce((n, d) => n + d.items.filter((i) => i.kind !== "transit").length, 0);

/** Copy, edit and delete, with an undo instead of an "are you sure". */
export function TripMenu({ trip }: { trip: Trip }) {
  const router = useRouter(),
    duplicate = useAvara((s) => s.duplicateTrip),
    remove = useAvara((s) => s.deleteTrip),
    upsert = useAvara((s) => s.upsertTrip),
    toast = useAvara((s) => s.toast);
  return (
    <Menu
      iconOnly
      align="right"
      className="relative z-10"
      label={`More for ${trip.title}`}
      icon={<Ellipsis size={22} strokeWidth={2.4} aria-hidden />}
      actions={[
        {
          label: "Edit with Avara",
          icon: <PencilLine size={19} aria-hidden />,
          run: () => router.push(`/plan?trip=${trip.id}`),
        },
        {
          label: "Make a copy",
          icon: <Copy size={19} aria-hidden />,
          run: () => {
            duplicate(trip.id);
            toast("Copied to your drafts");
          },
        },
        ...(stageOf(trip) === "completed"
          ? [
              {
                label: "I didn't go",
                hint: "Moves it to Saved plans",
                icon: <CalendarX2 size={19} aria-hidden />,
                run: () => {
                  upsert({ ...trip, status: "saved", startDate: undefined });
                  toast("Moved to Saved plans. Next time.", { label: "Undo", run: () => upsert(trip) });
                },
              },
            ]
          : []),
        {
          label: "Delete",
          danger: true,
          icon: <Trash2 size={19} aria-hidden />,
          run: () => {
            remove(trip.id);
            toast(`${trip.title} deleted`, { label: "Undo", run: () => upsert(trip) });
          },
        },
      ]}
    />
  );
}

/** The next trip out: an oversized boarding pass with the countdown on its stub. */
export function NextTrip({ trip }: { trip: Trip }) {
  const d = destinationBySlug(trip.destinations[0])!,
    left = countdown(trip) ?? "",
    count = left.match(/^\d+/)?.[0],
    cost = computeBudget(trip);
  const list = packingFor([...new Set(trip.destinations.flatMap((s) => destinationBySlug(s)!.moods))]),
    packed = list.filter((p) => trip.packed.includes(p.id)).length;
  const facts = [
    ["From", cityById(trip.from).name],
    ["When", tripDates(trip)],
    ["Who", trip.travellers === 1 ? "Just you" : plural(trip.travellers, "person", "people")],
    ["Around", money(cost.total)],
  ];
  return (
    <article className="relative drop-shadow-[0_10px_12px_rgb(6_38_40/.28)]">
      <div className="ticket grid bg-paper [--n:0px] lg:[--at:calc(100%-15rem)] lg:[--n:15px] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_15rem]">
        <div className="photo-img aspect-[16/9] lg:aspect-auto lg:min-h-[23rem]">
          <Photo id={cover(trip)} alt="" sizes="(min-width:1024px) 480px, 92vw" preload />
        </div>
        <div className="flex flex-col px-5 pt-6 pb-6 sm:px-8 lg:py-8">
          <div className="flex items-start justify-between gap-3">
            <h2 className="h-lg text-teal">
              <Link href={tripHref(trip.id)}>{trip.title}</Link>
            </h2>
            <TripMenu trip={trip} />
          </div>
          <p className="hand text-xl/snug text-ink-soft">{d.line}</p>
          <dl className="mt-5 mb-6 grid grid-cols-2 gap-x-6 gap-y-3">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-ink-soft">{k}</dt>
                <dd className="num font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-auto flex flex-wrap gap-3">
            <ButtonLink href={tripHref(trip.id)}>Open trip</ButtonLink>
            <ButtonLink look="paper" href={`/plan?trip=${trip.id}`}>
              Edit plan
            </ButtonLink>
          </div>
        </div>
        <div className="grain flex items-center justify-between gap-4 border-dotted border-teal/40 bg-lime px-5 py-4 text-teal sm:px-8 lg:flex-col lg:justify-center lg:border-l-3 lg:px-5 lg:text-center">
          <p>
            {count ? (
              <>
                <span className="display num block text-6xl lg:text-[6.5rem]">{count}</span>
                <span className="text-lg font-bold">{left.replace(/^\d+ /, "")}</span>
              </>
            ) : (
              <span className="display block text-3xl lg:text-4xl">{left}</span>
            )}
          </p>
          <p className="hand text-xl/snug">
            {packed ? `${packed} of ${list.length} things packed` : "Nothing packed. Classic."}
          </p>
        </div>
      </div>
    </article>
  );
}

/** Everyday row for upcoming, draft and saved trips. */
export function TripRow({
  trip,
  tilt = -2,
  tag,
  heading: H = "h2",
}: {
  trip: Trip;
  tilt?: number;
  tag?: string;
  heading?: "h2" | "h3";
}) {
  const draft = trip.status === "draft",
    cost = computeBudget(trip);
  return (
    <article className="group relative flex items-start gap-4 py-6 sm:gap-7">
      <div
        className="photo w-28 shrink-0 pb-[0.6rem] transition-[rotate] duration-300 ease-paper group-hover:rotate-0! sm:w-44"
        style={{ rotate: `${tilt}deg` }}
      >
        <div className="photo-img aspect-[4/3]">
          <Photo id={cover(trip)} alt="" sizes="176px" />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        {tag && <p className="hand text-lg/snug text-ocean-deep">{tag}</p>}
        <H className="h-md text-teal">
          <Link
            href={draft ? `/plan?trip=${trip.id}` : tripHref(trip.id)}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {trip.title}
          </Link>
        </H>
        <p className="mt-0.5">
          {tripDates(trip)} from {cityById(trip.from).name}, for {trip.travellers === 1 ? "one" : trip.travellers}
        </p>
        <p className="num mt-0.5 text-ink-soft">
          {plural(things(trip), "thing")} to do, around {money(cost.total)}
        </p>
        {draft && (
          <p className="mt-2 font-bold text-teal underline decoration-lime decoration-3 underline-offset-4">
            Keep planning
          </p>
        )}
      </div>
      <TripMenu trip={trip} />
    </article>
  );
}

/** A finished trip, stuck in the album. */
export function MemoryCard({
  trip,
  tilt,
  tape,
}: {
  trip: Trip;
  tilt: number;
  tape?: "lime" | "sunset" | "ocean" | "sun";
}) {
  return (
    <article className="group relative">
      <div
        className="photo relative transition-[rotate] duration-500 ease-paper group-hover:rotate-0!"
        style={{ rotate: `${tilt}deg` }}
      >
        {tape && <Tape colour={tape} className="-top-4 left-1/2 -ml-13" style={{ rotate: `${-tilt * 1.5}deg` }} />}
        <div className="photo-img aspect-square">
          <Photo id={cover(trip)} alt="" sizes="(min-width:1024px) 380px, (min-width:640px) 46vw, 92vw" />
        </div>
        <p className="hand px-1 pt-2 pb-2.5 text-xl text-teal">
          {trip.notes[0]?.text.slice(0, 60) ?? destinationBySlug(trip.destinations[0])!.note}
        </p>
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div>
          <h2 className="h-md text-teal">
            <Link href={tripHref(trip.id)} className="after:absolute after:inset-0 after:content-['']">
              {trip.title}
            </Link>
          </h2>
          <p className="text-ink-soft">{tripDates(trip)}</p>
        </div>
        <TripMenu trip={trip} />
      </div>
    </article>
  );
}

/** A date or a free afternoon, kept as a handwritten list. */
export function OutingNote({ outing: o, className }: { outing: Outing; className?: string }) {
  const drop = useAvara((s) => s.dropOuting),
    keep = useAvara((s) => s.keepOuting),
    toast = useAvara((s) => s.toast);
  const text = [
    `${o.title}, ${cityById(o.city).name}${o.date ? `, ${dayLabel(parseDay(o.date))}` : ""}`,
    ...o.steps.map((s) => `- ${s.time ? `${s.time}: ` : ""}${s.title}`),
    `Around ${money(o.total)}${o.people > 1 ? " for two" : ""}`,
  ].join("\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied. Send it before you overthink it.");
    } catch {
      toast("Copying is blocked in this browser.");
    }
  };
  return (
    <article className={cx("sheet relative px-5 pt-5 pb-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="h-md text-teal">{o.title}</h2>
          <p className="text-ink-soft">
            {o.kind === "date" ? "Date" : "A few hours"} in {cityById(o.city).name}
            {o.date && `, ${dayLabel(parseDay(o.date))}`}
          </p>
        </div>
        <Menu
          iconOnly
          align="right"
          label={`More for ${o.title}`}
          icon={<Ellipsis size={22} strokeWidth={2.4} aria-hidden />}
          actions={[
            { label: "Copy as text", icon: <Copy size={19} aria-hidden />, run: () => void copy() },
            {
              label: "Delete",
              danger: true,
              icon: <Trash2 size={19} aria-hidden />,
              run: () => {
                drop(o.id);
                toast(`${o.title} deleted`, { label: "Undo", run: () => keep(o) });
              },
            },
          ]}
        />
      </div>
      <ol className="mt-3 divide-y divide-dashed divide-[#c9b988]">
        {o.steps.map((s, i) => (
          <li key={i} className="flex gap-3 py-2">
            <span className="num w-16 shrink-0 text-ink-soft">{s.time ?? `Stop ${i + 1}`}</span>
            <span className="flex-1 font-medium">{s.title}</span>
          </li>
        ))}
      </ol>
      <p className="num mt-2 border-t-2 border-dashed border-line pt-2.5 font-bold">
        {money(o.total)}{" "}
        <span className="font-normal text-ink-soft">{o.people > 1 ? "for two, roughly" : "each, roughly"}</span>
      </p>
    </article>
  );
}
