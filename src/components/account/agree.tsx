"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm, type Resolver } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { EDITION } from "@/data/legal";
import { agreeSchema } from "@/lib/schemas";
import { api } from "@/services";
import type { User } from "@/types";
import { CountMe } from "./count-me";
import { Fault } from "./fault";
import { Tick } from "./tick";

/** What every account starts with. Google can't tick this for anyone, so people who come that way see it here. */
export const Terms = () => (
  <>
    I&rsquo;m 18 or over, and I&rsquo;ve read and accept the{" "}
    <Link href="/terms" className="link font-semibold">
      terms
    </Link>{" "}
    and the{" "}
    <Link href="/privacy" className="link font-semibold">
      privacy policy
    </Link>
    .
  </>
);

/** Someone has signed in, but their account isn't open until they have agreed to the terms. Nothing is kept before that. */
export function Agree({
  user,
  title,
  lead,
  stop,
  onOpen,
  onStop,
  fault: first,
  children,
}: {
  user: User;
  title: string;
  lead: ReactNode;
  /** What the way out is called. */
  stop: string;
  /** `count` is whether their visits may be counted. */
  onOpen: (u: User, since: string, count: boolean) => void;
  onStop: () => Promise<void>;
  fault?: string;
  children?: ReactNode;
}) {
  type Values = z.infer<typeof agreeSchema>;
  const [fault, setFault] = useState(first),
    [stopping, setStopping] = useState(false),
    [count, setCount] = useState(false),
    panel = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(agreeSchema) as unknown as Resolver<Values>,
    defaultValues: { name: user.name },
  });
  useEffect(() => panel.current?.focus(), []);

  const open = handleSubmit(async ({ name }) => {
    setFault(undefined);
    const r = await api.account.open(user.id, EDITION);
    if (!r.ok) return setFault(r.message);
    // The name can be changed later, so it isn't worth stopping for.
    if (name !== user.name) await api.auth.rename(name);
    onOpen({ ...user, name }, r.data.since, count);
  });
  return (
    <div ref={panel} tabIndex={-1} className="outline-none">
      <h2 className="h-md text-teal">{title}</h2>
      <p className="mt-2">{lead}</p>
      <form noValidate onSubmit={open} className="mt-6 space-y-5">
        <Field label="Name" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
        </Field>
        <Tick {...register("terms")} error={errors.terms?.message}>
          <Terms />
        </Tick>
        <CountMe value={count} onChange={setCount} />
        {children}
        <Fault>{fault}</Fault>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting || stopping}>
            {isSubmitting ? "One moment..." : "Open my account"}
          </Button>
          <Button
            look="ghost"
            disabled={isSubmitting || stopping}
            onClick={async () => {
              setStopping(true);
              await onStop();
              setStopping(false);
            }}
          >
            {stop}
          </Button>
        </div>
      </form>
    </div>
  );
}
