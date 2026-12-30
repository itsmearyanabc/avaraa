"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Fault } from "@/components/account/fault";
import { NoAccounts } from "@/components/account/no-accounts";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { useMounted } from "@/hooks";
import { emailSchema } from "@/lib/schemas";
import { api } from "@/services";

export function ForgotForm() {
  const awake = useMounted(),
    [sent, setSent] = useState<string>(),
    [fault, setFault] = useState<string>(),
    panel = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });
  useEffect(() => {
    if (sent) panel.current?.focus();
  }, [sent]);

  if (!api.auth.connected)
    return <NoAccounts>There&rsquo;s no password to reset. Everything you save stays in this browser.</NoAccounts>;
  if (sent)
    return (
      <div ref={panel} tabIndex={-1} className="outline-none">
        <h2 className="h-md text-teal">Check your email</h2>
        <p className="mt-2">
          If there&rsquo;s an account for <strong className="[overflow-wrap:anywhere]">{sent}</strong>, a link is on its
          way. Give it a few minutes, and look in spam too.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/sign-in">Back to sign in</ButtonLink>
          <Button look="paper" onClick={() => setSent(undefined)}>
            Try another email
          </Button>
        </div>
      </div>
    );
  return (
    <form
      noValidate
      method="post"
      className="space-y-5"
      onSubmit={handleSubmit(async ({ email }) => {
        setFault(undefined);
        const r = await api.auth.sendReset(email);
        if (r.ok) setSent(email);
        else setFault(r.message);
      })}
    >
      <Field label="Email" error={errors.email?.message}>
        {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
      </Field>
      <Fault>{fault}</Fault>
      <Button type="submit" className="w-full" disabled={!awake || isSubmitting}>
        {isSubmitting ? "One moment..." : "Send me a link"}
      </Button>
      <p className="text-center">
        Remembered it?{" "}
        <Link href="/sign-in" className="link font-semibold">
          Sign in
        </Link>
      </p>
    </form>
  );
}
