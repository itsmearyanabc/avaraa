"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Fault } from "@/components/account/fault";
import { NoAccounts } from "@/components/account/no-accounts";
import { PasswordField } from "@/components/account/password-field";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeletons } from "@/components/ui/feedback";
import { useUrlState } from "@/hooks/use-url-state";
import { newPasswordSchema } from "@/lib/schemas";
import { api } from "@/services";

/** Where a link ended up. Takes the focus, so a screen reader hears it. */
function Outcome({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => panel.current?.focus(), []);
  return (
    <div ref={panel} tabIndex={-1} className="outline-none">
      <h2 className="h-md text-teal">{title}</h2>
      <p className="mt-2">{children}</p>
      <div className="mt-6 flex flex-wrap gap-3">{action}</div>
    </div>
  );
}

function NewPassword({ code }: { code: string }) {
  const [done, setDone] = useState(false),
    [fault, setFault] = useState<string>();
  // Checking the link first means nobody thinks up a password for one that has run out.
  const link = useQuery({
    queryKey: ["reset", code],
    queryFn: () => api.auth.readReset(code),
    staleTime: Infinity,
    retry: false,
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "" },
  });
  if (done)
    return (
      <Outcome title="That's changed" action={<ButtonLink href="/sign-in">Sign in</ButtonLink>}>
        Sign in with your new password. Your other devices will ask for it too.
      </Outcome>
    );
  if (!link.data) return <Skeletons n={2} className="space-y-5" item="h-20" />;
  if (!link.data.ok)
    return (
      <Outcome
        title="That link won't open"
        action={
          <>
            <ButtonLink href="/forgot-password">Send a new link</ButtonLink>
            {link.data.code === "network" && (
              <Button look="paper" onClick={() => void link.refetch()}>
                Try again
              </Button>
            )}
          </>
        }
      >
        {link.data.message}
      </Outcome>
    );
  return (
    <form
      noValidate
      method="post"
      className="space-y-5"
      onSubmit={handleSubmit(async ({ password }) => {
        setFault(undefined);
        const r = await api.auth.finishReset(code, password);
        if (r.ok) setDone(true);
        else setFault(r.message);
      })}
    >
      <p>
        Choose a new password for <strong className="[overflow-wrap:anywhere]">{link.data.data}</strong>.
      </p>
      {/* Tells a password manager which account this is for. */}
      <input type="email" autoComplete="username" value={link.data.data} readOnly hidden />
      <PasswordField
        {...register("password")}
        label="New password"
        hint="At least 10 characters. A short sentence works well."
        error={errors.password?.message}
        autoComplete="new-password"
      />
      <Fault>{fault}</Fault>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "One moment..." : "Change my password"}
      </Button>
    </form>
  );
}

/** Asks for a press, because some mail apps open every link in an email to check it, and that would use this one up. */
function ConfirmEmail({ code }: { code: string }) {
  const [state, setState] = useState<"ask" | "busy" | "done">("ask"),
    [fault, setFault] = useState<string>();
  if (state === "done")
    return (
      <Outcome title="Thanks, that's confirmed" action={<ButtonLink href="/my-trips">See your trips</ButtonLink>}>
        We know the address is yours, so a reset link will always find you.
      </Outcome>
    );
  return (
    <div>
      <h2 className="h-md text-teal">Is this email yours?</h2>
      <p className="mt-2">Press the button and we&rsquo;ll know we can reach you there.</p>
      <div className="mt-5 empty:hidden">
        <Fault>{fault}</Fault>
      </div>
      <Button
        className="mt-6"
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          setFault(undefined);
          const r = await api.auth.confirmEmail(code);
          setState(r.ok ? "done" : "ask");
          if (!r.ok) setFault(r.message);
        }}
      >
        {state === "busy" ? "One moment..." : "Yes, it's mine"}
      </Button>
    </div>
  );
}

export function EmailLink() {
  const [params, , ready] = useUrlState(),
    mode = params.get("mode"),
    code = params.get("oobCode");
  if (!api.auth.connected)
    return <NoAccounts>Links like this one only do something once accounts are switched on.</NoAccounts>;
  if (!ready) return <Skeletons n={2} className="space-y-5" item="h-20" />;
  if (code && mode === "resetPassword") return <NewPassword key={code} code={code} />;
  if (code && mode === "verifyEmail") return <ConfirmEmail key={code} code={code} />;
  return (
    <Outcome title="Part of the link is missing" action={<ButtonLink href="/sign-in">Sign in</ButtonLink>}>
      Go back to the email and press the link there, or copy the whole address across.
    </Outcome>
  );
}
