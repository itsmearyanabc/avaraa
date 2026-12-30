"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { ChevronRight } from "lucide-react";
import { Fault } from "@/components/account/fault";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeletons } from "@/components/ui/feedback";
import { Choices, CitySelect, Field, Range } from "@/components/ui/form";
import { cities } from "@/data/cities";
import { moods } from "@/data/moods";
import { useMe } from "@/hooks/use-account";
import { HAS_ACCOUNTS, UNREACHABLE } from "@/lib/accounts";
import { money, plural } from "@/lib/format";
import { profileSchema } from "@/lib/schemas";
import { useAvara } from "@/store";
import type { Mood, User } from "@/types";
import { TravelDna } from "./dna";
import { Passport } from "./passport";

const FOOD = ["Vegetarian", "Vegan", "Jain", "Halal", "Seafood", "Street food"],
  toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((v) => v !== x) : [...list, x]);

function Details({ user }: { user: User }) {
  const setUser = useAvara((s) => s.setUser),
    toast = useAvara((s) => s.toast);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  });
  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => {
        setUser({ ...user, ...v });
        reset(v);
        toast("Details saved");
      })}
      className="space-y-5"
    >
      <Field label="Name" error={errors.name?.message}>
        {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
      </Field>
      <Button type="submit" look="teal" disabled={!isDirty}>
        Save details
      </Button>
    </form>
  );
}

/** Someone with an account. Their email is what they sign in with, so it isn't something to edit in passing. */
function Name({ user }: { user: User }) {
  const setUser = useAvara((s) => s.setUser),
    toast = useAvara((s) => s.toast),
    [fault, setFault] = useState<string>();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<{ name: string }>({
    resolver: zodResolver(profileSchema.pick({ name: true })),
    defaultValues: { name: user.name },
  });
  return (
    <form
      noValidate
      onSubmit={handleSubmit(async ({ name }) => {
        setFault(undefined);
        const r = await import("@/services").then(
          ({ api }) => api.auth.rename(name),
          () => UNREACHABLE,
        );
        if (!r.ok) return setFault(r.message);
        setUser(r.data);
        reset({ name });
        toast("Name saved");
      })}
      className="space-y-5"
    >
      <Field label="Name" error={errors.name?.message}>
        {(p) => <input {...p} {...register("name")} autoComplete="name" className="field" />}
      </Field>
      <p>
        You sign in as <strong className="[overflow-wrap:anywhere]">{user.email}</strong>.{" "}
        <Link href="/settings/account" className="link font-semibold">
          Account settings
        </Link>
      </p>
      <Fault>{fault}</Fault>
      <Button type="submit" look="teal" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? "Saving..." : "Save name"}
      </Button>
    </form>
  );
}

function Preferences() {
  const prefs = useAvara((s) => s.prefs),
    set = useAvara((s) => s.setPrefs);
  return (
    <div className="space-y-8">
      <Choices
        legend="What calls you"
        multiple
        options={moods.map((m) => ({ id: m.id, label: m.label }))}
        value={prefs.moods}
        onChange={(m: Mood) => set({ moods: toggle(prefs.moods, m) })}
      />
      <Choices
        legend="On your plate"
        multiple
        options={FOOD.map((id) => ({ id, label: id }))}
        value={prefs.food}
        onChange={(f) => set({ food: toggle(prefs.food, f) })}
      />
      <div className="max-w-lg">
        <Range
          label="What a trip usually costs you"
          min={2000}
          max={80000}
          step={1000}
          value={prefs.tripBudget || 2000}
          onChange={(n) => set({ tripBudget: n <= 2000 ? 0 : n })}
          format={(n) => (n <= 2000 ? "Not saying" : `${money(n)} each`)}
        />
        <p className="text-ink-soft">
          If you don&rsquo;t mention money in a request, Avara compares the plan with this.
        </p>
      </div>
      <div className="grid max-w-lg gap-5 sm:grid-cols-2">
        <Field label="Home city">
          {(p) => (
            <CitySelect
              {...p}
              cities={cities}
              value={prefs.homeCity}
              onChange={(e) => set({ homeCity: e.target.value })}
            />
          )}
        </Field>
        <Field label="Avara speaks">
          {(p) => (
            <select
              {...p}
              className="field"
              value={prefs.language}
              onChange={(e) => set({ language: e.target.value as typeof prefs.language })}
            >
              {["English", "Hinglish", "Hindi"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          )}
        </Field>
      </div>
    </div>
  );
}

export function ProfileView() {
  const hydrated = useAvara((s) => s.hydrated),
    user = useMe(),
    live = user?.provenance === "live",
    privacy = useAvara((s) => s.privacy),
    notes = useAvara((s) => s.notifications);
  const on = Object.values(privacy).filter(Boolean).length,
    told = Object.values(notes).filter(Boolean).length;
  const rows = [
    ...(HAS_ACCOUNTS
      ? [["Account", user ? "Email, password and what's saved" : "Not signed in", "/settings/account"]]
      : []),
    ["Privacy", `${on} of 5 permissions on`, "/settings/privacy"],
    ["Notifications", told ? `${plural(told, "kind")} switched on` : "All off", "/settings#notifications"],
    ["Connected accounts", "None connected", "/settings/integrations"],
    ["Your data", live ? "Download or delete it" : "Download or erase it", "/settings#data"],
  ];
  return (
    <>
      <PageHead
        title={hydrated && user ? `Hey, ${user.name.split(" ")[0]}` : "You, but outside"}
        lead="How you like to travel. Avara plans around it."
        tone="sun"
        className="[&>div]:pb-40! lg:[&>div]:pb-52!"
      />
      <Sheet>
        <div className="wrap flow-root pb-20 lg:pb-28">
          <div className="relative z-20 -mt-28 lg:-mt-36">
            {hydrated ? <Passport /> : <Skeletons n={1} item="h-72" />}
          </div>
          <div className="mt-16 lg:mt-24">{hydrated ? <TravelDna /> : <Skeletons n={1} item="h-96" />}</div>
        </div>
      </Sheet>
      <Sheet colour="sand">
        <div className="wrap grid items-start gap-x-16 gap-y-14 pt-10 pb-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:pt-14 lg:pb-28">
          <section aria-labelledby="likes">
            <h2 id="likes" className="h-lg text-teal">
              What you like
            </h2>
            <p className="mt-2 mb-7 text-ink-soft">Saved as you go.</p>
            {hydrated && <Preferences />}
          </section>
          <div className="space-y-14">
            <section aria-labelledby="details">
              <h2 id="details" className="h-lg mb-6 text-teal">
                Your details
              </h2>
              {hydrated &&
                (live ? (
                  <Name key={user.id} user={user} />
                ) : user ? (
                  <Details key={user.id} user={user} />
                ) : HAS_ACCOUNTS ? (
                  <div>
                    <p className="mb-5 text-lg">
                      You&rsquo;re not signed in, and you don&rsquo;t have to be. An account keeps your trips and saved
                      places on every device you use.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <ButtonLink href="/sign-up">Create an account</ButtonLink>
                      <ButtonLink look="paper" href="/sign-in">
                        Sign in
                      </ButtonLink>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="mb-5 text-lg">
                      There&rsquo;s no profile on this device yet. A demo one takes a name and an email, and neither
                      leaves your browser.
                    </p>
                    <ButtonLink href="/sign-up">Make a demo profile</ButtonLink>
                  </div>
                ))}
            </section>
            <section aria-labelledby="account">
              <h2 id="account" className="h-md text-teal">
                Everything else
              </h2>
              <ul className="mt-2 divide-y divide-dashed divide-[#bda978]">
                {rows.map(([l, v, h]) => (
                  <li key={l}>
                    <Link href={h} className="group flex min-h-16 items-center gap-4 py-2">
                      <span className="flex-1">
                        <strong className="block">{l}</strong>
                        <span className="text-ink-soft">{hydrated ? v : " "}</span>
                      </span>
                      <ChevronRight
                        size={20}
                        strokeWidth={2.4}
                        aria-hidden
                        className="text-teal transition-transform group-hover:translate-x-1"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </Sheet>
    </>
  );
}
