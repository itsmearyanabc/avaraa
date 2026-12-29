"use client";
import Link from "next/link";
import { useState } from "react";
import { Download, LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DemoTag, Skeletons } from "@/components/ui/feedback";
import { Choices, CitySelect, Field, SwitchRow } from "@/components/ui/form";
import { cities } from "@/data/cities";
import { useMounted } from "@/hooks";
import { download } from "@/lib/export";
import { isoDay, listOf, plural } from "@/lib/format";
import { useAvara } from "@/store";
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

/** Everything this browser is holding, as a readable list. */
export function useHeld() {
  const s = useAvara();
  const counts: [number, string, string?][] = [
    [s.trips.length, "trip"],
    [s.saved.length, "saved thing"],
    [s.outings.length, "outing"],
    [s.bookings.length, "practice booking"],
    [s.quotes.length, "agency request"],
    [s.history.length + (s.chat.length ? 1 : 0), "conversation"],
  ];
  return counts.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many));
}

export function EraseButton() {
  const [open, setOpen] = useState(false),
    held = useHeld(),
    erase = useAvara((s) => s.eraseEverything),
    toast = useAvara((s) => s.toast);
  return (
    <>
      <Button look="paper" className="text-sunset-deep!" onClick={() => setOpen(true)}>
        <Trash2 size={18} strokeWidth={2.3} aria-hidden /> Erase everything
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Erase everything?">
        <p>
          {held.length
            ? `This removes ${listOf(held)} from this browser, along with your profile and settings.`
            : "This resets your profile and settings."}{" "}
          There&rsquo;s no copy anywhere else, so it can&rsquo;t be undone.
        </p>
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
    held = useHeld();
  if (!s.hydrated || !mounted) return <Skeletons n={3} className="space-y-6" item="h-40" />;
  const copy = () => {
    const {
      user,
      prefs,
      privacy,
      notifications,
      still,
      saved,
      collections,
      trips,
      chat,
      history,
      outings,
      quotes,
      bookings,
    } = s;
    download(
      `avara-data-${isoDay(new Date())}.json`,
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          user,
          prefs,
          privacy,
          notifications,
          still,
          saved,
          collections,
          trips,
          chat,
          history,
          outings,
          quotes,
          bookings,
        },
        null,
        2,
      ),
      "application/json",
    );
  };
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
        <p className="mt-2">
          {held.length ? `This browser is holding ${listOf(held)}.` : "Nothing saved yet, apart from your settings."}{" "}
          None of it has been sent anywhere.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button look="paper" onClick={copy}>
            <Download size={18} strokeWidth={2.3} aria-hidden /> Download a copy
          </Button>
          <EraseButton />
        </div>
      </section>
      {s.user && (
        <section aria-labelledby="who">
          <h2 id="who" className="h-md text-teal">
            Signed in as {s.user.name}
          </h2>
          <p className="mt-2">A demo profile with the email {s.user.email}. Signing out keeps your trips here.</p>
          <Button
            look="paper"
            className="mt-5"
            onClick={() => {
              const u = s.user!;
              s.setUser(null);
              s.toast("Signed out", { label: "Undo", run: () => s.setUser(u) });
            }}
          >
            <LogOut size={18} strokeWidth={2.3} aria-hidden /> Sign out
          </Button>
        </section>
      )}
    </div>
  );
}
