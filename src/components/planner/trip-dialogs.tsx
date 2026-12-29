"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Search } from "lucide-react";
import { Photo } from "@/components/brand/print";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Choices, CitySelect, Field, Stepper } from "@/components/ui/form";
import { cities } from "@/data/cities";
import { destinationBySlug, destinations } from "@/data/destinations";
import { legTo } from "@/lib/budget";
import { hours, inr, isoDay, money } from "@/lib/format";
import { editTrip } from "@/lib/planner/edit";
import { customActivitySchema } from "@/lib/schemas";
import type { ItineraryDay, Trip } from "@/types";
import { KIND, SLOT_LABEL } from "./kinds";
import { TRIP_TYPES } from "./trip-details";

type Edit = (fn: (t: Trip) => Trip, said?: string) => void;

/** Name, dates, people and starting city. Changes apply straight away. */
export function TripSettings({
  trip,
  edit,
  open,
  onClose,
}: {
  trip: Trip;
  edit: Edit;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Trip details" side="bottom">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Trip name" className="sm:col-span-2">
          {(p) => (
            <input
              {...p}
              className="field"
              maxLength={80}
              defaultValue={trip.title}
              onBlur={(e) => {
                const title = e.target.value.trim();
                if (title && title !== trip.title) edit((t) => ({ ...t, title, updatedAt: new Date().toISOString() }));
              }}
            />
          )}
        </Field>
        <Field label="Starting from">
          {(p) => (
            <CitySelect
              {...p}
              cities={cities}
              value={trip.from}
              onChange={(e) => edit((t) => editTrip.setFrom(t, e.target.value))}
            />
          )}
        </Field>
        <Field label="Leaving on" hint={trip.startDate ? undefined : "Add a date to see the weekday for each day"}>
          {(p) => (
            <input
              {...p}
              type="date"
              min={isoDay(new Date())}
              className="field"
              value={trip.startDate ?? ""}
              onChange={(e) =>
                edit((t) => ({ ...t, startDate: e.target.value || undefined, updatedAt: new Date().toISOString() }))
              }
            />
          )}
        </Field>
        <Stepper label="People" value={trip.travellers} onChange={(n) => edit((t) => editTrip.setTravellers(t, n))} />
        <Choices
          className="sm:col-span-2"
          legend="Who is going"
          options={TRIP_TYPES}
          value={trip.type}
          onChange={(type) => edit((t) => ({ ...t, type, updatedAt: new Date().toISOString() }))}
        />
      </div>
      <Button className="mt-7" onClick={onClose}>
        Done
      </Button>
    </Dialog>
  );
}

/** Pick a different place. The days are rebuilt around it and the budget is recalculated. */
export function SwapPlace({
  trip,
  slug,
  edit,
  onClose,
}: {
  trip: Trip;
  slug: string | null;
  edit: Edit;
  onClose: () => void;
}) {
  const [q, setQ] = useState(""),
    from = slug ? destinationBySlug(slug)! : null;
  const list = destinations
    .filter(
      (d) =>
        !trip.destinations.includes(d.slug) &&
        `${d.name} ${d.state} ${d.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      from
        ? b.moods.filter((m) => from.moods.includes(m)).length - a.moods.filter((m) => from.moods.includes(m)).length
        : 0,
    );
  return (
    <Dialog
      open={!!from}
      onClose={() => {
        onClose();
        setQ("");
      }}
      title={from ? `Swap ${from.name} for...` : "Swap"}
      side="bottom"
    >
      <label className="relative block">
        <span className="sr-only">Search places</span>
        <Search
          size={19}
          strokeWidth={2.4}
          aria-hidden
          className="absolute top-1/2 left-3.5 -translate-y-1/2 text-teal"
        />
        <input
          type="search"
          className="field pl-11"
          placeholder="Search places"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <ul className="mt-3 divide-y divide-dashed divide-[#c9b988]">
        {list.map((d) => {
          const l = legTo(trip.from, d.slug);
          return (
            <li key={d.slug}>
              <button
                type="button"
                className="group flex w-full items-center gap-4 py-3 text-left"
                onClick={() => {
                  edit(
                    (t) => editTrip.replaceDestination(t, from!.slug, d.slug),
                    `${from!.name} swapped for ${d.name}`,
                  );
                  onClose();
                  setQ("");
                }}
              >
                <span className="photo-img block size-16 shrink-0">
                  <Photo id={d.photos[0]} alt="" sizes="64px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="display block text-xl text-teal group-hover:underline">{d.name}</span>
                  <span className="block text-[0.9375rem] text-ink-soft">
                    {l.mode}, about {hours(l.hours)} away. From {money(d.perDay.budget)} a day.
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <p className="py-8 text-center text-ink-soft">Nothing by that name yet. Try a state or a kind of place.</p>
      )}
    </Dialog>
  );
}

type Custom = z.infer<typeof customActivitySchema>;
/** Add a suggestion for this place, somewhere to eat, or something of your own. */
export function AddThing({
  trip,
  day,
  edit,
  onClose,
}: {
  trip: Trip;
  day: ItineraryDay | null;
  edit: Edit;
  onClose: () => void;
}) {
  const d = day && destinationBySlug(day.destination)!,
    used = new Set(trip.days.flatMap((x) => x.items.map((i) => i.activityId ?? i.title))),
    n = day ? trip.days.findIndex((x) => x.id === day.id) + 1 : 0;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Custom>({
    resolver: zodResolver(customActivitySchema),
    defaultValues: { title: "", slot: "afternoon", hours: 1.5, cost: 0 },
  });
  const close = () => {
    onClose();
    reset();
  };
  const row = "flex w-full items-center gap-3.5 py-2.5 text-left";
  return (
    <Dialog open={!!day} onClose={close} title={`Add to day ${n}`} side="bottom">
      {d && (
        <div className="space-y-7">
          <div>
            <ul className="divide-y divide-dashed divide-[#c9b988]">
              {d.activities
                .filter((a) => !used.has(a.id))
                .map((a) => {
                  const { icon: I, ink } = KIND[a.kind];
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={`${row} group`}
                        onClick={() => {
                          edit((t) => editTrip.addItem(t, day.id, a.id), `${a.title} added`);
                          close();
                        }}
                      >
                        <span
                          aria-hidden
                          className={`grid size-10 shrink-0 place-items-center rounded-[48%_52%_50%_50%] ${ink}`}
                        >
                          <I size={19} strokeWidth={2.2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold group-hover:underline">{a.title}</span>
                          <span className="block text-[0.9375rem] text-ink-soft">
                            {SLOT_LABEL[a.slot]}, {hours(a.hours)}
                          </span>
                        </span>
                        <span className="num font-semibold">{inr(a.cost)}</span>
                      </button>
                    </li>
                  );
                })}
              {d.food
                .filter((f) => !used.has(f.dish))
                .map((f) => {
                  const { icon: I, ink } = KIND.food;
                  return (
                    <li key={f.dish}>
                      <button
                        type="button"
                        className={`${row} group`}
                        onClick={() => {
                          edit(
                            (t) =>
                              editTrip.addCustom(t, day.id, {
                                title: f.dish,
                                slot: "afternoon",
                                cost: f.cost,
                                hours: 1,
                                note: f.where,
                                kind: "food",
                              }),
                            `${f.dish} added`,
                          );
                          close();
                        }}
                      >
                        <span
                          aria-hidden
                          className={`grid size-10 shrink-0 place-items-center rounded-[48%_52%_50%_50%] ${ink}`}
                        >
                          <I size={19} strokeWidth={2.2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold group-hover:underline">{f.dish}</span>
                          <span className="block text-[0.9375rem] text-ink-soft">{f.where}</span>
                        </span>
                        <span className="num font-semibold">{inr(f.cost)}</span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
          <form
            noValidate
            onSubmit={handleSubmit((v) => {
              edit((t) => editTrip.addCustom(t, day.id, v), `${v.title} added`);
              close();
            })}
            className="border-t-2 border-dashed border-line pt-5"
          >
            <h3 className="h-md text-teal">Something of your own</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-6">
              <Field label="What is it?" className="sm:col-span-6" error={errors.title?.message}>
                {(p) => <input {...p} {...register("title")} className="field" placeholder="Lunch with Riya" />}
              </Field>
              <Field label="When" className="sm:col-span-2">
                {(p) => (
                  <select {...p} {...register("slot")} className="field">
                    {Object.entries(SLOT_LABEL).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Hours" className="sm:col-span-2" error={errors.hours?.message}>
                {(p) => (
                  <input
                    {...p}
                    {...register("hours", { valueAsNumber: true })}
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={12}
                    className="field num"
                  />
                )}
              </Field>
              <Field label="₹ each" className="sm:col-span-2" error={errors.cost?.message}>
                {(p) => (
                  <input
                    {...p}
                    {...register("cost", { valueAsNumber: true })}
                    type="number"
                    min={0}
                    step={50}
                    className="field num"
                  />
                )}
              </Field>
            </div>
            <Button type="submit" className="mt-5">
              Add to day {n}
            </Button>
          </form>
        </div>
      )}
    </Dialog>
  );
}
