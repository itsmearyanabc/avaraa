"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Stepper } from "@/components/ui/form";
import { useMounted } from "@/hooks";
import { addDays, dayRange, isoDay, money, parseDay, plural, uid } from "@/lib/format";
import { nights as countNights, staySchema } from "@/lib/schemas";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { Stay } from "@/types";

type Values = z.infer<typeof staySchema>;

/** Dates, people, price. Availability is asked for, and the answer is shown as it comes back. */
export function BookingCard({ stay: s }: { stay: Stay }) {
  const router = useRouter(),
    upsert = useAvara((x) => x.upsertBooking),
    mounted = useMounted(),
    [answer, setAnswer] = useState<{ ok: boolean; text: string } | null>(null);
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(staySchema),
    defaultValues: { from: "", to: "", room: s.rooms[0].name, guests: Math.min(2, s.rooms[0].sleeps) },
  });
  const v = useWatch({ control }) as Values,
    room = s.rooms.find((r) => r.name === v.room) ?? s.rooms[0],
    nights = countNights(v.from, v.to),
    rooms = Math.ceil(v.guests / room.sleeps),
    total = room.price * nights * rooms,
    today = mounted ? isoDay(new Date()) : undefined;
  const check = handleSubmit(async (d) => {
    const r = await api.stays.availability(s.slug, d.from, d.to);
    setAnswer(
      r.ok
        ? { ok: true, text: `${plural(r.data.rooms, "room")} free on those dates.` }
        : { ok: false, text: r.message },
    );
  });
  const carryOn = () => {
    const d = getValues(),
      id = uid("bk");
    upsert({
      id,
      kind: "stay",
      ref: s.slug,
      title: s.name,
      photo: s.photos[0],
      date: d.from,
      until: d.to,
      qty: rooms,
      amount: total,
      status: "draft",
      createdAt: new Date().toISOString(),
      sub: `${plural(rooms, "room")} (${room.name}), ${plural(d.guests, "guest")}`,
      lines: [
        {
          label: `${money(room.price)} × ${plural(nights, "night")}${rooms > 1 ? ` × ${rooms} rooms` : ""}`,
          amount: total,
        },
      ],
    });
    router.push(`/checkout?booking=${id}`);
  };
  const changed = () => setAnswer(null);
  return (
    <form noValidate onSubmit={check} onChange={changed} className="sheet grain relative px-5 pt-6 pb-6">
      <p className="num">
        <strong className="text-3xl text-teal">{money(room.price)}</strong>{" "}
        <span className="text-ink-soft">a night</span>
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Field label="Check in" error={errors.from?.message}>
          {(p) => (
            <input
              {...p}
              {...register("from", {
                onChange: (e) => {
                  const t = getValues("to");
                  if (e.target.value && (!t || t <= e.target.value))
                    setValue("to", isoDay(addDays(parseDay(e.target.value), 2)));
                },
              })}
              type="date"
              min={today}
              className="field px-2.5!"
            />
          )}
        </Field>
        <Field label="Check out" error={errors.to?.message}>
          {(p) => <input {...p} {...register("to")} type="date" min={v.from || today} className="field px-2.5!" />}
        </Field>
      </div>
      <Field label="Room" className="mt-4" error={errors.room?.message}>
        {(p) => (
          <select {...p} {...register("room")} className="field">
            {s.rooms.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}, sleeps {r.sleeps}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="mt-4">
        <Controller
          control={control}
          name="guests"
          render={({ field }) => (
            <Stepper
              label="Guests"
              value={field.value}
              max={12}
              onChange={(n) => {
                field.onChange(n);
                changed();
              }}
            />
          )}
        />
      </div>
      {nights > 0 && (
        <dl className="num mt-5 border-t-2 border-dashed border-line pt-4">
          <div className="flex justify-between gap-4">
            <dt>
              {money(room.price)} × {plural(nights, "night")}
              {rooms > 1 && ` × ${rooms} rooms`}
            </dt>
            <dd className="font-semibold">{money(total)}</dd>
          </div>
          <div className="mt-1 flex justify-between gap-4 text-lg font-bold text-teal">
            <dt>Before taxes</dt>
            <dd>{money(total)}</dd>
          </div>
        </dl>
      )}
      <div aria-live="polite">
        {answer && (
          <div className="mt-4 bg-sand px-4 py-3" style={{ borderRadius: "5px 9px 6px 10px" }}>
            <p className="font-semibold">{dayRange(parseDay(v.from), parseDay(v.to))}</p>
            <p>{answer.text}</p>
          </div>
        )}
      </div>
      {answer ? (
        <Button className="mt-4 w-full" onClick={carryOn}>
          {answer.ok ? "Book it" : "Continue in demo mode"}
        </Button>
      ) : (
        <Button type="submit" className="mt-5 w-full" disabled={isSubmitting}>
          {isSubmitting ? "Asking..." : "Check these dates"}
        </Button>
      )}
      <p className="mt-3 text-center text-sm text-ink-soft">Nothing is charged at this step.</p>
    </form>
  );
}
