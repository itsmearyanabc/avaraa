"use client";
import Link from "next/link";
import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { SignOut } from "@/components/account/sign-out";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DemoTag, Skeletons } from "@/components/ui/feedback";
import { Choices, CitySelect, Field, SwitchRow } from "@/components/ui/form";
import { cities } from "@/data/cities";
import { useMounted } from "@/hooks";
import { useEverything, useMe } from "@/hooks/use-account";
import { plural } from "@/lib/format";
import { takeOut } from "@/lib/take-out";
import { useAvara, waitingIn } from "@/store";
import type { NotificationSettings } from "@/types";

const NOTES: [keyof NotificationSettings, string, string][] = [
  ["tripReminders", "Trip reminders", "A nudge to pack, and what's first on the day you leave."],
  ["weekendIdeas", "Weekend ideas", "One suggestion on a Thursday. Never more than that."],
  ["priceNotes", "Price notes", "When a saved stay gets noticeably cheaper."],
  ["safety", "Safety notes", "Weather and road closures for places you're about to visit."],
];
const LANG = [
  { id: "English", label: "English" },
  { id: "Hinglish", label: "Hinglish" },
  { id: "Hindi", label: <span lang="hi">हिन्दी</span> },
] as const;

/** Empties this browser. Someone with an account is sent to where the account itself can be deleted. */
export function EraseButton() {
  const [open, setOpen] = useState(false),
    me = useMe(),
    held = useEverything(),
    theirs = useAvara((s) => s.account?.name),
    waiting = useAvara(waitingIn),
    erase = useAvara((s) => s.eraseEverything),
    toast = useAvara((s) => s.toast);
  if (me?.provenance === "live")
    return (
      <ButtonLink look="paper" className="text-sunset-deep!" href="/settings/account#leaving">
        <Trash2 size={18} strokeWidth={2.3} aria-hidden /> Delete my account
      </ButtonLink>
    );
  return (
    <>
      <Button look="paper" className="text-sunset-deep!" onClick={() => setOpen(true)}>
        <Trash2 size={18} strokeWidth={2.3} aria-hidden /> Erase everything
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Erase everything?">
        <p>
          {held
            ? `This removes ${held} from this browser, along with your profile and settings.`
            : "This resets your profile and settings."}{" "}
          {theirs
            ? `What had reached ${theirs}'s account is still in it.`
            : "There's no copy anywhere else, so it can't be undone."}
        </p>
        {waiting > 0 && (
          <p className="mt-3">
            {plural(waiting, "change")} made here never got that far, so {waiting === 1 ? "it's" : "they're"} gone for
            good.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            className="bg-sunset-deep! text-paper! [--edge:#7a230a]"
            onClick={() => {
              erase();
              setOpen(false);
              toast("All gone. Clean slate.");
            }}
          >
            Erase it all
          </Button>
          <Button look="paper" onClick={() => setOpen(false)}>
            Keep it
          </Button>
        </div>
      </Dialog>
    </>
  );
}

export function GeneralSettings() {
  const s = useAvara(),
    mounted = useMounted(),
    me = useMe(),
    held = useEverything();
  if (!s.hydrated || !mounted) return <Skeletons n={3} className="space-y-6" item="h-40" />;
  return (
    <div className="space-y-14">
      <section aria-labelledby="planning">
        <h2 id="planning" className="h-md text-teal">
          Planning
        </h2>
        <div className="mt-5 max-w-sm">
          <Field label="Home city" hint="Every plan starts here unless you say otherwise.">
            {(p) => (
              <CitySelect
                {...p}
                cities={cities}
                value={s.prefs.homeCity}
                onChange={(e) => s.setPrefs({ homeCity: e.target.value })}
              />
            )}
          </Field>
        </div>
        <Choices
          className="mt-6"
          legend="Avara replies in"
          options={[...LANG]}
          value={s.prefs.language}
          onChange={(language) => s.setPrefs({ language })}
        />
        <p className="mt-2 text-ink-soft">Write in Hindi or Hinglish and it answers in kind, whatever you pick here.</p>
        <p className="mt-5">
          <Link href="/profile" className="link font-semibold">
            Travel DNA, moods and food
          </Link>{" "}
          are on your profile.
        </p>
      </section>
      <section id="notifications" aria-labelledby="notes" className="scroll-mt-28">
        <h2 id="notes" className="h-md text-teal">
          Notifications
        </h2>
        <DemoTag className="mt-2">
          This build can&rsquo;t send messages yet. Your choices are kept for when it can.
        </DemoTag>
        <div className="mt-2 divide-y divide-dashed divide-[#c9b988]">
          {NOTES.map(([k, l, h]) => (
            <SwitchRow
              key={k}
              label={l}
              hint={h}
              checked={s.notifications[k]}
              onChange={(v) => s.setNotifications({ [k]: v })}
            />
          ))}
        </div>
      </section>
      <section aria-labelledby="motion">
        <h2 id="motion" className="h-md text-teal">
          Motion
        </h2>
        <div className="mt-2">
          <SwitchRow
            label="Moving artwork"
            hint="Drifting waves, clouds and stars. If your device asks for less motion, they hold still whatever you pick here."
            checked={!s.still}
            onChange={(on) => s.setStill(!on)}
          />
        </div>
      </section>
      <section id="data" aria-labelledby="yours" className="scroll-mt-28">
        <h2 id="yours" className="h-md text-teal">
          Your data
        </h2>
        {me?.provenance === "live" ? (
          <p className="mt-2">
            {held ? `Avara is holding ${held}.` : "Nothing saved yet, apart from your settings."} Conversations,
            practice bookings and agency requests are only in this browser. Everything else is in your account as well.
          </p>
        ) : (
          <p className="mt-2">
            {held ? `This browser is holding ${held}.` : "Nothing saved yet, apart from your settings."} None of it has
            been sent anywhere.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <Button look="paper" onClick={() => void takeOut()}>
            <Download size={18} strokeWidth={2.3} aria-hidden /> Download a copy
          </Button>
          <EraseButton />
        </div>
      </section>
      {me && (
        <section aria-labelledby="who">
          <h2 id="who" className="h-md text-teal">
            Signed in as {me.name}
          </h2>
          {me.provenance === "live" ? (
            <p className="mt-2">
              Your email, your password and what you&rsquo;ve agreed to are in{" "}
              <Link href="/settings/account" className="link font-semibold">
                account settings
              </Link>
              .
            </p>
          ) : (
            <p className="mt-2">A demo profile with the email {me.email}. Signing out keeps your trips here.</p>
          )}
          <SignOut className="mt-5" />
        </section>
      )}
    </div>
  );
}
