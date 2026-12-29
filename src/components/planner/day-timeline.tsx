"use client";
import { ArrowDown, ArrowUp, EllipsisVertical, GripVertical, Plus, Trash2 } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Tape } from "@/components/brand/art";
import { FlightPath } from "@/components/brand/flight";
import { Photo } from "@/components/brand/print";
import { destinationBySlug } from "@/data/destinations";
import { addDays, cx, dayLabel, hours, inr, money, parseDay } from "@/lib/format";
import { mapsUrl } from "@/lib/geo";
import { editTrip, partsOf } from "@/lib/planner/edit";
import type { ItineraryDay, ItineraryItem, Trip } from "@/types";
import { KIND, SLOT_LABEL } from "./kinds";

type Edit = (fn: (t: Trip) => Trip, said?: string) => void;

/** The journey in or out, printed as a boarding pass. The plane crosses it once, when it scrolls into view. */
function Leg({ item, place }: { item: ItineraryItem; place: string }) {
  const home = item.title.startsWith("Head home to "),
    [from, to] = home ? [place, item.title.slice(13)] : item.title.split(" to ");
  return (
    <div className="on-dark ticket grain grid grid-cols-[minmax(0,1fr)_5.5rem] bg-teal text-ivory [--at:calc(100%-5.5rem)] [--n:9px] sm:grid-cols-[minmax(0,1fr)_7rem] sm:[--at:calc(100%-7rem)]">
      <div className="px-4 py-3.5 sm:px-5">
        <div className="flex items-end gap-3">
          <p className="display text-xl text-lime sm:text-2xl">{from}</p>
          <FlightPath
            d="M6 40 C50 6 150 6 194 40"
            box={[200, 46]}
            plane={36}
            stroke={3.2}
            dash="1 8"
            colour="#ccfb48"
            dur={2.6}
            className="h-10 min-w-0 flex-1"
          />
          <p className="display text-xl text-lime sm:text-2xl">{to}</p>
        </div>
        <p className="mt-1.5 text-[0.9375rem]">{item.note}</p>
      </div>
      <div className="perf grid content-center justify-items-center border-ivory/40 px-2 text-center">
        <span className="num text-lg font-bold">{hours(item.hours)}</span>
        <span className="text-sm text-ivory/85">{home ? "heading home" : "on the way"}</span>
      </div>
    </div>
  );
}

/** Which activity has its tools open. Held above the days so it survives a move from one day to another. */
export interface Tools {
  id: string | null;
  set: (id: string | null) => void;
}

function Thing({
  item,
  trip,
  day,
  index,
  last,
  edit,
  tools,
  first,
  end,
}: {
  item: ItineraryItem;
  trip: Trip;
  day: ItineraryDay;
  index: number;
  last: boolean;
  edit?: Edit;
  tools?: Tools;
  first: boolean;
  end: boolean;
}) {
  const drag = useDragControls(),
    toggle = useRef<HTMLButtonElement>(null),
    { icon: Icon, ink } = KIND[item.kind],
    strip = `tools-${item.id}`,
    open = tools?.id === item.id;
  // Crossing into another day mounts a new row. Take focus along so keyboard users keep their place.
  const arrived = useRef(open);
  useEffect(() => {
    if (arrived.current) toggle.current?.focus();
  }, []);
  const move = (e: MouseEvent<HTMLButtonElement>, dir: -1 | 1) => {
    const b = e.currentTarget;
    edit!((t) => editTrip.moveItem(t, day.id, item.id, dir));
    requestAnimationFrame(() => {
      if (b.isConnected) (b.disabled ? toggle.current : b)?.focus();
    });
  };
  const body = (
    <>
      {!last && (
        <svg
          aria-hidden
          viewBox="0 0 40 100"
          preserveAspectRatio="none"
          className="absolute top-12 left-0 h-[calc(100%-2.6rem)] w-10 text-sunset"
          fill="none"
        >
          <path
            d={index % 2 ? "M20 0 C4 30 36 68 20 100" : "M20 0 C36 30 4 68 20 100"}
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeDasharray="0.5 9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      <span
        aria-hidden
        className={cx(
          "relative mt-0.5 grid size-10 shrink-0 place-items-center shadow-[0_2px_4px_-1px_rgb(6_38_40/.4)] print:text-teal! print:shadow-none",
          ink,
        )}
        style={{ borderRadius: index % 2 ? "46% 54% 50% 50% / 52% 46% 54% 48%" : "54% 46% 48% 52% / 47% 55% 45% 53%" }}
      >
        <Icon size={19} strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[0.9375rem] text-ink-soft">
              {SLOT_LABEL[item.slot]}, {hours(item.hours)}
            </p>
            <h4 className="text-[1.0625rem]/snug font-bold">{item.title}</h4>
          </div>
          <p className="num pt-0.5 font-semibold">{inr(item.cost)}</p>
          {edit && (
            <div className="-my-1 -mr-2 flex">
              <button
                type="button"
                aria-label={`Drag ${item.title}`}
                tabIndex={-1}
                aria-hidden
                onPointerDown={(e) => drag.start(e)}
                className="icon-btn w-8! cursor-grab touch-none text-ink-soft active:cursor-grabbing"
              >
                <GripVertical size={19} aria-hidden />
              </button>
              <button
                ref={toggle}
                type="button"
                aria-expanded={open}
                aria-controls={strip}
                aria-label={`Change ${item.title}`}
                onClick={() => tools!.set(open ? null : item.id)}
                className="icon-btn text-teal"
              >
                <EllipsisVertical size={20} aria-hidden />
              </button>
            </div>
          )}
        </div>
        {item.note && <p className="hand pr-6 text-lg/snug text-ink-soft">{item.note}</p>}
        {!edit && item.coords && (
          <a
            href={mapsUrl(item.coords)}
            target="_blank"
            rel="noreferrer"
            className="link inline-flex min-h-9 items-center text-[0.9375rem] font-semibold text-teal print:hidden"
            aria-label={`Directions to ${item.title}, opens Google Maps`}
          >
            Directions
          </a>
        )}
        {edit && open && (
          <div id={strip} className="a-rise mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className="slip" disabled={first} onClick={(e) => move(e, -1)}>
              <ArrowUp size={17} aria-hidden /> Earlier
            </button>
            <button type="button" className="slip" disabled={end} onClick={(e) => move(e, 1)}>
              <ArrowDown size={17} aria-hidden /> Later
            </button>
            {trip.days.length > 1 && (
              <select
                aria-label={`Move ${item.title} to another day`}
                className="field min-h-11! w-auto py-1.5! text-[0.9375rem]! font-semibold"
                value=""
                onChange={(e) => {
                  const n = trip.days.findIndex((d) => d.id === e.target.value) + 1;
                  edit((t) => editTrip.moveToDay(t, day.id, item.id, e.target.value), `Moved to day ${n}`);
                }}
              >
                <option value="" disabled>
                  Move to...
                </option>
                {trip.days.map(
                  (d, i) =>
                    d.id !== day.id && (
                      <option key={d.id} value={d.id}>
                        Day {i + 1}
                      </option>
                    ),
                )}
              </select>
            )}
            <button
              type="button"
              className="slip text-sunset-deep"
              onClick={() => {
                tools!.set(null);
                edit((t) => editTrip.removeItem(t, day.id, item.id), `${item.title} removed`);
              }}
            >
              <Trash2 size={17} aria-hidden /> Remove
            </button>
          </div>
        )}
      </div>
    </>
  );
  const shell = "relative flex gap-3.5 pb-6 sm:gap-4";
  if (!edit) return <li className={shell}>{body}</li>;
  return (
    <Reorder.Item
      value={item.id}
      layout="position"
      dragListener={false}
      dragControls={drag}
      tabIndex={undefined}
      whileDrag={{ scale: 1.02, rotate: -0.6 }}
      className={cx(shell, "bg-paper")}
    >
      {body}
    </Reorder.Item>
  );
}

/** Every day of a trip. Activities can be dragged within a day or across days. */
export function Days({
  trip,
  edit,
  onAdd,
  className,
}: {
  trip: Trip;
  edit?: Edit;
  onAdd?: (day: ItineraryDay) => void;
  className?: string;
}) {
  const [id, set] = useState<string | null>(null);
  const days = (
    <div className={className}>
      {trip.days.map((d, i) => (
        <DayTimeline key={d.id} trip={trip} index={i} edit={edit} tools={{ id, set }} onAdd={onAdd} />
      ))}
    </div>
  );
  return edit ? <Reorder.Board>{days}</Reorder.Board> : days;
}

/** One day of the journal. Without `edit` it renders as a plain, printable list. */
function DayTimeline({
  trip,
  index,
  edit,
  tools,
  onAdd,
}: {
  trip: Trip;
  index: number;
  edit?: Edit;
  tools?: Tools;
  onAdd?: (day: ItineraryDay) => void;
}) {
  const day = trip.days[index],
    d = destinationBySlug(day.destination)!,
    { arrive, things, leave } = partsOf(day),
    n = trip.days.length;
  const spend = things.reduce((s, i) => s + i.cost, 0),
    time = things.reduce((s, i) => s + i.hours, 0),
    title = `day-${day.id}`;
  const rows = things.map((item, i) => (
    <Thing
      key={item.id}
      item={item}
      trip={trip}
      day={day}
      index={i}
      last={i === things.length - 1}
      edit={edit}
      tools={tools}
      first={index === 0 && i === 0}
      end={index === n - 1 && i === things.length - 1}
    />
  ));
  return (
    <section aria-labelledby={title} className="relative break-inside-avoid-page">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              className="display bg-sun px-3 pt-1.5 pb-1 text-xl text-teal"
              style={{ borderRadius: "4px 8px 3px 9px", rotate: index % 2 ? "1.2deg" : "-1.4deg" }}
            >
              Day {index + 1}
            </span>
            <span className="hand text-lg text-ink-soft">
              {trip.startDate ? `${dayLabel(addDays(parseDay(trip.startDate), index))}, ${d.name}` : d.name}
            </span>
          </div>
          <h3 id={title} className="h-md mt-2.5 text-teal">
            {day.title}
          </h3>
          <p className="num mt-0.5 text-[0.9375rem] text-ink-soft">
            {things.length ? (
              <>
                About {hours(time)} of plans{spend > 0 && <>, {money(spend)} each</>}
              </>
            ) : (
              "Nothing planned. That counts as a plan."
            )}
          </p>
        </div>
        <figure
          aria-hidden
          className={cx(
            "relative -mt-3 w-20 shrink-0 bg-paper p-1.5 pb-4 shadow-[0_1px_2px_rgb(6_38_40/.25),0_8px_16px_-8px_rgb(6_38_40/.5)] sm:w-28 sm:p-2 sm:pb-6 print:hidden",
            index % 2 ? "-rotate-3" : "rotate-3",
          )}
        >
          <Tape
            colour={(["lime", "sunset", "ocean", "sun"] as const)[index % 4]}
            className="-top-3 left-1/2 w-14! -translate-x-1/2 -rotate-6 sm:w-18!"
          />
          <div className="photo-img aspect-square">
            <Photo id={d.photos[(index + 1) % d.photos.length]} alt="" sizes="112px" />
          </div>
        </figure>
      </div>

      <div className="mt-5">
        {arrive.map((i) => (
          <div key={i.id} className="mb-6">
            <Leg item={i} place={d.name} />
          </div>
        ))}
        {edit ? (
          <Reorder.Group
            axis="y"
            values={things.map((i) => i.id)}
            onReorder={(ids: string[], moved: string) => edit((t) => editTrip.placeThings(t, day.id, ids, moved))}
            className="min-h-4"
          >
            {rows}
          </Reorder.Group>
        ) : (
          <ul>{rows}</ul>
        )}
        {edit && (
          <div className="mb-6 flex flex-wrap items-center gap-x-1 print:hidden">
            <button type="button" className="btn-ghost -ml-2 pl-2 text-teal" onClick={() => onAdd?.(day)}>
              <Plus size={19} strokeWidth={2.6} aria-hidden /> Add something
            </button>
            {n > 1 && (
              <button
                type="button"
                className="btn-ghost font-medium! text-ink-soft"
                onClick={() => edit((t) => editTrip.removeDay(t, day.id), `Day ${index + 1} removed`)}
              >
                Remove this day
              </button>
            )}
          </div>
        )}
        {leave.map((i) => (
          <Leg key={i.id} item={i} place={d.name} />
        ))}
      </div>
    </section>
  );
}
