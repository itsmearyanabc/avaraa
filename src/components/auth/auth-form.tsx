"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import type { z } from "zod";
import { Agree, Terms } from "@/components/account/agree";
import { BringAlong } from "@/components/account/bring-along";
import { CountMe } from "@/components/account/count-me";
import { Fault } from "@/components/account/fault";
import { GoogleButton } from "@/components/account/google-button";
import { PasswordField } from "@/components/account/password-field";
import { SignOut } from "@/components/account/sign-out";
import { Tick } from "@/components/account/tick";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { EDITION } from "@/data/legal";
import { useMounted } from "@/hooks";
import { useMe } from "@/hooks/use-account";
import { useUrlState } from "@/hooks/use-url-state";
import { nameFrom, plural, uid } from "@/lib/format";
import { signInSchema, signUpSchema } from "@/lib/schemas";
import { api } from "@/services";
import { useAvara, waitingIn } from "@/store";
import type { User } from "@/types";

type Values = z.infer<typeof signUpSchema>;
/** Only ever send someone back to a page on this site. */
const safePath = (p: string | null) =>
  p && /^\/(?![/\\])/.test(p) ? p : api.auth.connected ? "/my-trips" : "/profile";

/** Work that was cut off when a session ended. It waits for the person it belongs to. */
function Unfinished() {
  const name = useAvara((s) => s.account?.name),
    n = useAvara(waitingIn);
  if (!name || !n) return null;
  return (
    <p className="mb-6 border-l-4 border-sun bg-paper px-4 py-3">
      {plural(n, "change")} {name} made here {n === 1 ? "hasn't" : "haven't"} reached the account yet. Sign in as {name}{" "}
      to finish. Anyone else who signs in won&rsquo;t see {n === 1 ? "it" : "them"}.
    </p>
  );
}

export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const up = mode === "up",
    real = api.auth.connected,
    router = useRouter(),
    [params] = useUrlState(),
    next = safePath(params.get("next")),
    awake = useMounted(),
    user = useMe(),
    closed = useAvara((s) => s.sync.state === "closed"),
    setUser = useAvara((s) => s.setUser),
    join = useAvara((s) => s.join),
    toast = useAvara((s) => s.toast);
  const [offer, setOffer] = useState<{ user: User; message: string } | null>(null),
    [half, setHalf] = useState<{ user: User; fault?: string } | null>(null),
    [bring, setBring] = useState(true),
    [count, setCount] = useState(false),
    [fault, setFault] = useState<string>(),
    panel = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(up ? signUpSchema : signInSchema) as unknown as Resolver<Values>,
    defaultValues: { name: "", email: "", password: "" },
  });
  useEffect(() => {
    if (offer) panel.current?.focus();
  }, [offer]);

  const greet = (u: User) => {
    toast(`Good to see you, ${u.name.split(" ")[0]}`);
    router.push(next);
  };
  /** `counted` is only asked when an account opens. */
  const enter = (u: User, since: string, counted?: boolean) => {
    join(u, since, bring, counted);
    greet(u);
  };
  /** Signed in. Their account is either open already, or it opens once they have agreed to the terms. */
  const arrive = async (u: User, agreed = false) => {
    const r = agreed ? await api.account.open(u.id, EDITION) : await api.account.opened(u.id);
    if (r.ok && r.data) enter(u, r.data.since, agreed ? count : undefined);
    else if (r.ok || agreed) setHalf({ user: u, fault: r.ok ? undefined : r.message });
    else setFault(r.message);
  };
  const submit = handleSubmit(async (v) => {
    setFault(undefined);
    try {
      const r = up
        ? await api.auth.signUp({ name: v.name, email: v.email, password: v.password })
        : await api.auth.signIn(v.email, v.password);
      if (r.ok || r.code === "not-connected") resetField("password");
      if (r.ok) await arrive(r.data, up);
      else if (r.code === "not-connected")
        setOffer({
          message: r.message,
          user: { id: uid("user"), name: up ? v.name : nameFrom(v.email), email: v.email, provenance: "demo" },
        });
      else setFault(r.message);
    } catch {
      setFault("We couldn't reach the server. Check your connection and try again.");
    }
  });

  if (user && closed)
    return (
      <Agree
        user={user}
        title="Set your account up again?"
        lead="It isn't open any more, so nothing is being saved to it. If you open it again, what's in this browser goes back in."
        stop="Not now"
        onOpen={enter}
        onStop={async () => router.push("/")}
      />
    );
  if (user)
    return (
      <div>
        <p className="text-lg">
          You&rsquo;re already signed in as <strong>{user.name}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href={real ? "/my-trips" : "/profile"}>{real ? "See your trips" : "See your profile"}</ButtonLink>
          <SignOut />
        </div>
      </div>
    );
  if (half)
    return (
      <Agree
        user={half.user}
        fault={half.fault}
        title={`One last thing, ${half.user.name.split(" ")[0]}`}
        lead={
          <>
            You&rsquo;re signing in as <strong className="[overflow-wrap:anywhere]">{half.user.email}</strong>. Your
            account opens once you&rsquo;ve said yes to this.
          </>
        }
        stop="Stop, and forget me"
        onOpen={enter}
        onStop={async () => {
          const r = await api.account.abandon(half.user.id);
          if (!r.ok) await api.auth.signOut();
          setHalf(null);
        }}
      >
        <BringAlong value={bring} onChange={setBring} />
      </Agree>
    );
  if (offer)
    return (
      <div ref={panel} tabIndex={-1} className="outline-none">
        <p className="font-semibold text-sunset-deep">{offer.message}</p>
        <h2 className="h-md mt-3 text-teal">Carry on as {offer.user.name}?</h2>
        <p className="mt-2">
          A demo profile keeps your name and email in this browser so you can try everything. Your password was not
          stored.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setUser(offer.user);
              greet(offer.user);
            }}
          >
            Use a demo profile
          </Button>
          <Button look="paper" onClick={() => setOffer(null)}>
            Go back
          </Button>
        </div>
      </div>
    );
  return (
    <>
      {real && (
        <>
          <Unfinished />
          <GoogleButton onUser={arrive} onFault={setFault} />
          <p className="my-6 flex items-center gap-4 text-ink-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            or with your email
          </p>
        </>
      )}
      {/* Until scripts are running the button stays off and the method is POST, so a password can never end up in the address bar. */}
      <form noValidate method="post" onSubmit={submit} className="space-y-5">
        {up && (
          <Field label="Name" error={errors.name?.message}>
            {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
          </Field>
        )}
        <Field label="Email" error={errors.email?.message}>
          {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
        </Field>
        <div>
          <PasswordField
            {...register("password")}
            hint={up ? "At least 10 characters. A short sentence works well." : undefined}
            error={errors.password?.message}
            autoComplete={up ? "new-password" : "current-password"}
          />
          {real && !up && (
            <Link href="/forgot-password" className="link mt-1 inline-flex min-h-11 items-center font-semibold">
              Forgotten your password?
            </Link>
          )}
        </div>
        {up && (
          <Tick {...register("terms")} error={errors.terms?.message}>
            {real ? (
              <Terms />
            ) : (
              <>
                I&rsquo;ve read the{" "}
                <Link href="/terms" className="link font-semibold">
                  terms
                </Link>{" "}
                and the{" "}
                <Link href="/privacy" className="link font-semibold">
                  privacy policy
                </Link>
                .
              </>
            )}
          </Tick>
        )}
        {real && up && <CountMe value={count} onChange={setCount} />}
        {real && <BringAlong value={bring} onChange={setBring} />}
        <Fault>{fault}</Fault>
        <Button type="submit" className="w-full" disabled={!awake || isSubmitting}>
          {isSubmitting ? "One moment..." : up ? "Create an account" : "Sign in"}
        </Button>
        <p className="text-center">
          {up ? (
            <>
              Been here before?{" "}
              <Link href="/sign-in" className="link font-semibold">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href="/sign-up" className="link font-semibold">
                Create an account
              </Link>
            </>
          )}
        </p>
      </form>
    </>
  );
}
