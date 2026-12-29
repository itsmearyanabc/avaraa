"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { CreditCard, Landmark, Smartphone } from "lucide-react";
import { FlightPath } from "@/components/brand/flight";
import { Photo } from "@/components/brand/print";
import { PassportStamp } from "@/components/brand/stamp";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { MapLoader } from "@/components/planner/folded-map";
import { BackLink } from "@/components/ui/back-link";
import { Button, ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/feedback";
import { Field } from "@/components/ui/form";
import { useUrlState } from "@/hooks/use-url-state";
import { money } from "@/lib/format";
import { guestSchema } from "@/lib/schemas";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { BookingDraft } from "@/types";
import { bookingDates, listingHref } from "./shared";

type Values = z.infer<typeof guestSchema>;

/** The receipt. Same on every step, so nobody has to remember what they picked. */
function Receipt({ b }: { b: BookingDraft }) {
  return (
    <section aria-label="What you picked" className="sheet grain relative">
      {b.photo && (
        <div className="photo-img aspect-[16/8]">
          <Photo id={b.photo} alt="" sizes="(min-width:1024px) 400px, 92vw" />
        </div>
      )}
      <div className="px-5 pt-4 pb-5 sm:px-6">
        <h2 className="h-md text-teal">{b.title}</h2>
        <p>{bookingDates(b)}</p>
        <p className="text-ink-soft">{b.sub}</p>
        <dl className="num mt-4 border-t-2 border-dashed border-line pt-3">
          {b.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-4 py-0.5">
              <dt>{l.label}</dt>
              <dd className="font-semibold">{money(l.amount)}</dd>
            </div>
          ))}
          <div className="mt-2 flex justify-between gap-4 text-xl font-bold text-teal">
            <dt>Total</dt>
            <dd>{money(b.amount)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.9375rem] text-ink-soft">
          Sample price. A real listing would show taxes and fees here, before you pay.
        </p>
      </div>
    </section>
  );
}

const METHODS = [
  ["UPI", Smartphone],
  ["Cards", CreditCard],
  ["Net banking", Landmark],
] as const;

function GuestForm({
  b,
  onDone,
}: {
  b: BookingDraft;
  onDone: (r: { status: "held-demo" | "confirmed"; message: string; guest: Values }) => void;
}) {
  const user = useAvara((s) => s.user),
    [fault, setFault] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      name: b.guest?.name ?? user?.name ?? "",
      email: b.guest?.email ?? user?.email ?? "",
      phone: b.guest?.phone ?? "",
      agree: undefined,
    },
  });
  const submit = handleSubmit(async (v) => {
    setFault(undefined);
    window.scrollTo({ top: 0 });
    try {
      const r = await api.bookings.confirm({ ...b, guest: { name: v.name, email: v.email, phone: v.phone } });
      if (r.ok) onDone({ status: "confirmed", message: "You're going.", guest: v });
      else if (r.code === "not-connected") onDone({ status: "held-demo", message: r.message, guest: v });
      else setFault(r.message);
    } catch {
      setFault("We couldn't reach the booking service. Nothing was charged. Have another go.");
    }
  });
  if (isSubmitting)
    return (
      <div className="py-14">
        <MapLoader status="Asking the booking service..." />
      </div>
    );
  return (
    <form onSubmit={submit} noValidate className="space-y-9">
      <section aria-labelledby="who" className="space-y-5">
        <h2 id="who" className="h-md text-teal">
          Who&rsquo;s going?
        </h2>
        <Field label="Full name" hint="As it appears on your photo ID" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email?.message}>
            {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
          </Field>
          <Field label="Mobile number" error={errors.phone?.message}>
            {(p) => (
              <input
                {...p}
                {...register("phone")}
                type="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                className="field"
              />
            )}
          </Field>
        </div>
      </section>
      <section aria-labelledby="pay">
        <h2 id="pay" className="h-md text-teal">
          Payment
        </h2>
        <ul className="mt-3 divide-y divide-dashed divide-[#c9b988] border-y border-dashed border-[#c9b988]">
          {METHODS.map(([l, I]) => (
            <li key={l} className="flex items-center gap-3.5 py-3 text-ink-soft">
              <I size={21} strokeWidth={2} aria-hidden />
              <span className="flex-1 font-medium">{l}</span>
              <span>Not connected</span>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          There&rsquo;s no payment provider behind this demo, so we don&rsquo;t ask for card or UPI details. You can
          finish the steps, and nothing will be charged.
        </p>
      </section>
      <div>
        <label className="flex cursor-pointer items-start gap-3.5">
          <input
            type="checkbox"
            {...register("agree")}
            aria-invalid={!!errors.agree}
            aria-describedby={errors.agree ? "agree-e" : undefined}
            className="mt-1 size-5 shrink-0 accent-teal"
          />
          <span>
            I&rsquo;ve read the{" "}
            <Link href="/terms" className="link font-semibold">
              terms
            </Link>{" "}
            and the cancellation rules for this {b.kind}.
          </span>
        </label>
        {errors.agree && (
          <p id="agree-e" role="alert" className="mt-1.5 pl-8.5 text-[0.9375rem] font-medium text-sunset-deep">
            {errors.agree.message}
          </p>
        )}
      </div>
      {fault && (
        <p role="alert" className="border-l-4 border-sunset bg-paper px-4 py-3 font-medium">
          {fault}
        </p>
      )}
      <Button type="submit">Finish the practice run</Button>
    </form>
  );
}

/** Where every booking ends for now. Says plainly what did and didn't happen. */
function Outcome({ b, message }: { b: BookingDraft; message?: string }) {
  const real = b.status === "confirmed",
    head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  return (
    <div className="relative">
      {!real && (
        <PassportStamp
          top="PRACTICE"
          bottom="NOT BOOKED"
          sub="AVARA"
          colour="#b93a14"
          className="absolute top-0 right-0 hidden w-34 sm:block"
        />
      )}
      <div className="relative h-32 sm:h-40">
        <FlightPath
          d="M8 130 C90 40 170 130 230 80 S330 10 430 44"
          box={[460, 150]}
          plane={62}
          dur={2.6}
          delay={0.2}
          className="absolute inset-0 h-full w-full max-w-lg sm:max-w-[24rem]"
        />
      </div>
      <h2 ref={head} tabIndex={-1} className="h-lg text-teal outline-none">
        {real ? "Pack your bag" : "That's the whole thing"}
      </h2>
      <p className="mt-3 max-w-lg text-lg">
        {real ? message : (message ?? "This was a practice run. No money has moved and no reservation was made.")}
      </p>
      <p className="mt-2 max-w-lg">
        {b.guest && <>We&rsquo;ve kept it on this device for {b.guest.name}. </>}You&rsquo;ll find it under Bookings.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <ButtonLink href="/bookings">See bookings</ButtonLink>
        <ButtonLink look="paper" href={listingHref(b)}>
          Back to {b.title}
        </ButtonLink>
      </div>
    </div>
  );
}

const TITLE: Record<BookingDraft["status"], string> = {
  draft: "Nearly there",
  "held-demo": "Good practice",
  confirmed: "You're going",
  cancelled: "Not this time",
};

export function Checkout() {
  const [params, , ready] = useUrlState(),
    id = params.get("booking"),
    hydrated = useAvara((s) => s.hydrated),
    b = useAvara((s) => s.bookings.find((x) => x.id === id)),
    upsert = useAvara((s) => s.upsertBooking),
    [message, setMessage] = useState<string>();
  const page = (title: string, body: ReactNode) => (
    <>
      <PageHead title={title} tone="sky" />
      <Sheet>{body}</Sheet>
    </>
  );
  if (!hydrated || !ready)
    return page(
      "Nearly there",
      <div className="wrap grid gap-10 pt-24 pb-28 lg:grid-cols-[1fr_25rem]" aria-busy="true">
        <span className="sr-only" role="status">
          Loading
        </span>
        <div className="skeleton h-96" />
        <div className="skeleton h-80" />
      </div>,
    );
  if (!b)
    return page(
      "Checkout",
      <Empty
        art="boat"
        className="py-24"
        title="Nothing to check out"
        action={
          <>
            <ButtonLink href="/stays">Find a stay</ButtonLink>
            <ButtonLink look="paper" href="/events">
              See events
            </ButtonLink>
          </>
        }
      >
        Choose dates for a stay or tickets for an event first. We&rsquo;ll bring you back here.
      </Empty>,
    );
  return page(
    TITLE[b.status],
    <div className="wrap max-w-6xl pt-10 pb-24 lg:pt-14 lg:pb-32">
      <BackLink href={listingHref(b)}>{`Back to ${b.title}`}</BackLink>
      <div className="mt-6 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="max-lg:order-2">
          {b.status === "cancelled" ? (
            <div>
              <h2 className="h-lg text-teal">You cancelled this one</h2>
              <p className="mt-3 text-lg">Changed your mind back? Pick it up where you left off.</p>
              <Button className="mt-6" onClick={() => upsert({ ...b, status: "draft" })}>
                Start again
              </Button>
            </div>
          ) : b.status === "draft" ? (
            <GuestForm
              b={b}
              onDone={({ status, message: m, guest }) => {
                setMessage(m);
                upsert({ ...b, status, guest: { name: guest.name, email: guest.email, phone: guest.phone } });
                window.scrollTo({ top: 0 });
              }}
            />
          ) : (
            <Outcome b={b} message={message} />
          )}
        </div>
        <aside className="lg:sticky lg:top-28">
          <Receipt b={b} />
        </aside>
      </div>
    </div>,
  );
}
