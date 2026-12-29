"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Art } from "@/components/brand/art";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Verified } from "@/components/ui/feedback";
import { Choices, Field, Stepper } from "@/components/ui/form";
import { agencies } from "@/data/agencies";
import { destinationBySlug, destinations } from "@/data/destinations";
import { computeBudget } from "@/lib/budget";
import { isoDay, listOf, uid } from "@/lib/format";
import { quoteSchema } from "@/lib/schemas";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { QuoteRequest, Trip } from "@/types";
import { QuoteTable } from "./quote-table";

type Values = z.infer<typeof quoteSchema>;
export interface QuoteSeed {
  trip?: Trip;
  destination?: string;
  agencies?: string[];
  days?: number;
  budget?: number;
}

/**
 * Request a quotation from one or more agencies.
 * Contact details are only shared with the agencies ticked here, and only with consent.
 */
export function QuoteDialog({ open, onClose, seed = {} }: { open: boolean; onClose: () => void; seed?: QuoteSeed }) {
  const [sent, setSent] = useState<{ request: QuoteRequest; message: string } | null>(null);
  const close = () => {
    onClose();
    setSent(null);
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title={sent ? "Saved, not sent" : "Ask for quotations"}
      className={sent ? "w-[min(52rem,calc(100vw-1.5rem))]!" : "w-[min(42rem,calc(100vw-1.5rem))]!"}
    >
      {sent ? (
        <div>
          <div className="flex items-start gap-5">
            <p className="text-lg">{sent.message}</p>
            <Art name="boat" className="hidden h-20 w-auto sm:block" sizes="140px" />
          </div>
          <h3 className="h-md mt-7 mb-3 text-teal">What comparing will look like</h3>
          <QuoteTable request={sent.request} />
          <Button className="mt-6" onClick={close}>
            Done
          </Button>
        </div>
      ) : (
        <QuoteForm seed={seed} onSaved={(request, message) => setSent({ request, message })} />
      )}
    </Dialog>
  );
}

function QuoteForm({ seed, onSaved }: { seed: QuoteSeed; onSaved: (r: QuoteRequest, message: string) => void }) {
  const addQuote = useAvara((s) => s.addQuote),
    user = useAvara((s) => s.user),
    followUps = useAvara((s) => s.privacy.agencyContact),
    { trip } = seed;
  const start =
    trip?.destinations[0] ??
    seed.destination ??
    (seed.agencies?.length ? agencies.find((a) => a.slug === seed.agencies![0])!.serves[0] : "");
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      destination: start,
      startDate: trip?.startDate ?? "",
      days: trip?.days.length ?? seed.days ?? destinationBySlug(start)?.days[0] ?? 4,
      travellers: trip?.travellers ?? 2,
      budget: trip ? Math.ceil((trip.budget ?? computeBudget(trip).total) / 500) * 500 : seed.budget,
      notes: "",
      agencySlugs: seed.agencies?.length
        ? seed.agencies.filter((s) => agencies.some((a) => a.slug === s && a.serves.includes(start)))
        : agencies.filter((a) => a.serves.includes(start)).map((a) => a.slug),
      name: user?.name ?? "",
      contactBy: "email",
      email: user?.email ?? "",
      phone: "",
      consent: undefined,
    },
  });
  const place = useWatch({ control, name: "destination" }),
    by = useWatch({ control, name: "contactBy" }),
    picked = useWatch({ control, name: "agencySlugs" }),
    able = agencies.filter((a) => a.serves.includes(place));
  const submit = handleSubmit(async (v) => {
    const now = new Date().toISOString();
    const request: QuoteRequest = {
      id: uid("quote"),
      agencySlugs: v.agencySlugs,
      tripId: trip?.id,
      destination: v.destination,
      startDate: v.startDate,
      days: v.days,
      travellers: v.travellers,
      budget: v.budget,
      notes: v.notes,
      contact: { name: v.name, ...(v.contactBy === "email" ? { email: v.email } : { phone: v.phone }) },
      consent: { shareContact: v.consent, followUps, at: now },
      createdAt: now,
      status: "draft-local",
    };
    const r = await api.agencies.requestQuote(request);
    addQuote(r.ok ? { ...request, status: "sent" } : request);
    onSaved(request, r.ok ? "Your request is on its way. Replies will appear under Bookings." : r.message);
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Where to" error={errors.destination?.message}>
          {(p) => (
            <select
              {...p}
              {...register("destination", {
                onChange: (e) =>
                  setValue(
                    "agencySlugs",
                    agencies.filter((a) => a.serves.includes(e.target.value)).map((a) => a.slug),
                  ),
              })}
              className="field"
            >
              <option value="">Choose a place</option>
              {destinations
                .filter((d) => agencies.some((a) => a.serves.includes(d.slug)))
                .map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
            </select>
          )}
        </Field>
        <Field label="Starting on" error={errors.startDate?.message}>
          {(p) => <input {...p} {...register("startDate")} type="date" min={isoDay(new Date())} className="field" />}
        </Field>
        <div className="flex gap-5">
          <Controller
            control={control}
            name="days"
            render={({ field }) => <Stepper label="Days" value={field.value} max={30} onChange={field.onChange} />}
          />
          <Controller
            control={control}
            name="travellers"
            render={({ field }) => <Stepper label="People" value={field.value} max={50} onChange={field.onChange} />}
          />
        </div>
        <Field label="Budget for everyone" error={errors.budget?.message}>
          {(p) => (
            <div className="relative">
              <span aria-hidden className="absolute top-1/2 left-3.5 -translate-y-1/2 font-semibold text-ink-soft">
                ₹
              </span>
              <input
                {...p}
                {...register("budget", { valueAsNumber: true })}
                type="number"
                inputMode="numeric"
                min={1000}
                step={500}
                className="field num pl-8"
              />
            </div>
          )}
        </Field>
      </div>

      <fieldset>
        <legend className="font-semibold">Send to</legend>
        {able.length ? (
          <ul className="mt-1 divide-y divide-dashed divide-[#c9b988]">
            {able.map((a) => (
              <li key={a.slug}>
                <label className="flex cursor-pointer items-start gap-3.5 py-3">
                  <input
                    type="checkbox"
                    value={a.slug}
                    {...register("agencySlugs")}
                    className="mt-1 size-5 shrink-0 accent-teal"
                  />
                  <span className="min-w-0">
                    <span className="font-bold">{a.name}</span>{" "}
                    <Verified record={a.verification} className="ml-1.5 align-middle" />
                    <span className="block text-ink-soft">{a.specialities.join(", ")}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-ink-soft">Choose a place and we&rsquo;ll show who can take you there.</p>
        )}
        {errors.agencySlugs && (
          <p role="alert" className="mt-1 text-[0.9375rem] font-medium text-sunset-deep">
            {errors.agencySlugs.message}
          </p>
        )}
      </fieldset>

      <Field label="Anything they should know?" optional error={errors.notes?.message}>
        {(p) => (
          <textarea
            {...p}
            {...register("notes")}
            rows={3}
            className="field"
            placeholder="Vegetarian food, someone who can't do stairs, a birthday on day two..."
          />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
        </Field>
        <Controller
          control={control}
          name="contactBy"
          render={({ field }) => (
            <Choices
              legend="Reply by"
              options={[
                { id: "email", label: "Email" },
                { id: "phone", label: "Phone" },
              ]}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {by === "email" ? (
          <Field key="email" label="Email" error={errors.email?.message}>
            {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
          </Field>
        ) : (
          <Field key="phone" label="Mobile number" error={errors.phone?.message}>
            {(p) => (
              <input
                {...p}
                {...register("phone")}
                type="tel"
                autoComplete="tel"
                className="field"
                placeholder="98765 43210"
              />
            )}
          </Field>
        )}
      </div>

      <div className="bg-sand px-4 py-4 sm:px-5" style={{ borderRadius: "6px 10px 7px 12px" }}>
        <label className="flex cursor-pointer items-start gap-3.5">
          <input
            type="checkbox"
            {...register("consent")}
            aria-describedby="consent-note"
            aria-invalid={!!errors.consent}
            className="mt-1 size-5 shrink-0 accent-teal"
          />
          <span className="font-semibold">
            Share my name and {by === "email" ? "email" : "phone number"} with{" "}
            {picked?.length
              ? listOf(picked.map((s) => agencies.find((a) => a.slug === s)!.name))
              : "the agencies I pick"}
            , so they can reply.
          </span>
        </label>
        <p id="consent-note" className="mt-1.5 pl-8.5 text-[0.9375rem]">
          They see this request and nothing else from Avara.{" "}
          {followUps
            ? "They may write again later, as you allowed in privacy settings."
            : "They may only answer this request."}{" "}
          In this demo it stays on your device.
        </p>
        {errors.consent && (
          <p role="alert" className="mt-1.5 pl-8.5 text-[0.9375rem] font-medium text-sunset-deep">
            {errors.consent.message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Ask for quotations"}
      </Button>
    </form>
  );
}
