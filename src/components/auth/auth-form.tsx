"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import type { z } from "zod";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { useMounted } from "@/hooks";
import { useUrlState } from "@/hooks/use-url-state";
import { uid } from "@/lib/format";
import { signInSchema, signUpSchema } from "@/lib/schemas";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { User } from "@/types";

type Values = z.infer<typeof signUpSchema>;
/** Only ever send someone back to a page on this site. */
const safePath = (p: string | null) => (p && /^\/(?![/\\])/.test(p) ? p : "/profile");
const nameFrom = (email: string) => {
  const n =
    email
      .split("@")[0]
      .split(/[._\-+\d]/)
      .find(Boolean) ?? "Traveller";
  return n[0].toUpperCase() + n.slice(1);
};

export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const up = mode === "up",
    router = useRouter(),
    [params] = useUrlState(),
    next = safePath(params.get("next")),
    awake = useMounted(),
    user = useAvara((s) => s.user),
    setUser = useAvara((s) => s.setUser),
    toast = useAvara((s) => s.toast);
  const [offer, setOffer] = useState<{ user: User; message: string } | null>(null),
    [fault, setFault] = useState<string>(),
    [show, setShow] = useState(false),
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

  const enter = (u: User) => {
    setUser(u);
    toast(`Good to see you, ${u.name.split(" ")[0]}`);
    router.push(next);
  };
  const submit = handleSubmit(async (v) => {
    setFault(undefined);
    try {
      const r = up
        ? await api.auth.signUp({ name: v.name, email: v.email, password: v.password })
        : await api.auth.signIn(v.email, v.password);
      resetField("password");
      if (r.ok) enter(r.data);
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

  if (user)
    return (
      <div>
        <p className="text-lg">
          You&rsquo;re already signed in as <strong>{user.name}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/profile">See your profile</ButtonLink>
          <Button look="paper" onClick={() => setUser(null)}>
            Sign out
          </Button>
        </div>
      </div>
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
          <Button onClick={() => enter(offer.user)}>Use a demo profile</Button>
          <Button look="paper" onClick={() => setOffer(null)}>
            Go back
          </Button>
        </div>
      </div>
    );
  return (
    // Until scripts are running the button stays off and the method is POST, so a password can never end up in the address bar.
    <form noValidate method="post" onSubmit={submit} className="space-y-5">
      {up && (
        <Field label="Name" error={errors.name?.message}>
          {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
        </Field>
      )}
      <Field label="Email" error={errors.email?.message}>
        {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
      </Field>
      <Field
        label="Password"
        hint={up ? "At least 10 characters. A short sentence works well." : undefined}
        error={errors.password?.message}
      >
        {(p) => (
          <div className="relative">
            <input
              {...p}
              {...register("password")}
              type={show ? "text" : "password"}
              autoComplete={up ? "new-password" : "current-password"}
              className="field pr-20"
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-pressed={show}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-1 min-w-16 px-3 font-semibold text-teal"
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
        )}
      </Field>
      {up && (
        <div>
          <label className="flex cursor-pointer items-start gap-3.5">
            <input
              type="checkbox"
              {...register("terms")}
              aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? "terms-e" : undefined}
              className="mt-1 size-5 shrink-0 accent-teal"
            />
            <span>
              I&rsquo;ve read the{" "}
              <Link href="/terms" className="link font-semibold">
                terms
              </Link>{" "}
              and the{" "}
              <Link href="/privacy" className="link font-semibold">
                privacy policy
              </Link>
              .
            </span>
          </label>
          {errors.terms && (
            <p id="terms-e" role="alert" className="mt-1.5 pl-8.5 text-[0.9375rem] font-medium text-sunset-deep">
              {errors.terms.message}
            </p>
          )}
        </div>
      )}
      {fault && (
        <p role="alert" className="border-l-4 border-sunset bg-paper px-4 py-3 font-medium">
          {fault}
        </p>
      )}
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
  );
}
