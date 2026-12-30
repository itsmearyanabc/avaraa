"use client";
import Link from "next/link";
import { Skeletons } from "@/components/ui/feedback";
import { SwitchRow } from "@/components/ui/form";
import { useMe } from "@/hooks/use-account";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { useAvara } from "@/store";
import type { PrivacySettings } from "@/types";
import { EraseButton } from "./general";

/** Each hint says what the switch does in this build, not what a future one might do. */
const ROWS: [keyof PrivacySettings, string, string][] = [
  [
    "personalise",
    "Personal suggestions",
    "Plans follow your Travel DNA, moods and usual budget. Turn it off and everyone gets the same answer.",
  ],
  [
    "location",
    "Location for Near me",
    "Finds the closest of our seven cities when you tap Near me. Your position is used once, in the browser, then forgotten.",
  ],
  [
    "shareTripsByLink",
    "Share trips by link",
    "Lets you turn a trip into a link. Anyone holding the link can read the plan, but not your notes, packing list or budget limit.",
  ],
  [
    "agencyContact",
    "Follow-ups from agencies",
    "Lets an agency you've asked for a quotation write again later. Off means they may only answer the request.",
  ],
  [
    "analytics",
    HAS_ACCOUNTS ? "Count my visits" : "Anonymous usage data",
    HAS_ACCOUNTS
      ? "Notes the days you come by while you're signed in, and where and when your trips go, so we can see what helps. Turn it off and we delete those notes."
      : "There is no tracking in this build. If any is added, it stays off until you switch this on.",
  ],
];

export function PrivacyControls() {
  const hydrated = useAvara((s) => s.hydrated),
    privacy = useAvara((s) => s.privacy),
    set = useAvara((s) => s.setPrivacy),
    live = useMe()?.provenance === "live";
  if (!hydrated) return <Skeletons n={5} className="space-y-4" item="h-20" />;
  return (
    <div className="space-y-14">
      <section aria-labelledby="permissions">
        <h2 id="permissions" className="h-md text-teal">
          What Avara may do
        </h2>
        <div className="mt-2 divide-y divide-dashed divide-[#c9b988]">
          {ROWS.map(([k, l, h]) => (
            <SwitchRow key={k} label={l} hint={h} checked={privacy[k]} onChange={(v) => set({ [k]: v })} />
          ))}
        </div>
      </section>
      <section aria-labelledby="where">
        <h2 id="where" className="h-md text-teal">
          Where it all lives
        </h2>
        {live ? (
          <p className="mt-2">
            Trips, saved places, outings, your preferences and these switches are in your account, and in this browser
            while you&rsquo;re signed in. Conversations, practice bookings and agency requests are only in this browser
            and are never uploaded.
          </p>
        ) : (
          <p className="mt-2">
            In this browser, on this device. Trips, saved places, conversations and your profile sit in local storage
            and are never uploaded{HAS_ACCOUNTS ? " unless you sign in to an account" : ""}. Clear your browser data and
            they go with it.
          </p>
        )}
        <p className="mt-3">
          The full version is in the{" "}
          <Link href="/privacy" className="link font-semibold">
            privacy policy
          </Link>
          .
        </p>
        <div className="mt-5">
          <EraseButton />
        </div>
      </section>
    </div>
  );
}
