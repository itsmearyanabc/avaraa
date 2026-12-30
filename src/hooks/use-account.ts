"use client";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { listOf, plural } from "@/lib/format";
import { useAvara, type AvaraState } from "@/store";

/** Whoever is signed in. Once accounts are on, a demo profile left over from before doesn't count. */
export const useMe = () => useAvara((s) => (HAS_ACCOUNTS && s.user?.provenance !== "live" ? null : s.user));

/** Whether the account's copy has reached this browser. Until it has, an empty list doesn't mean there is nothing. */
export const useArrival = () =>
  useAvara(({ user, account, sync }): "here" | "coming" | "failed" =>
    !user || !account || sync.ready || sync.state === "closed"
      ? "here"
      : sync.state === "opening"
        ? "coming"
        : "failed",
  );

type Kept = Pick<AvaraState, "trips" | "saved" | "outings" | "bookings" | "quotes" | "history" | "chat">;
type Count = [n: number, one: string];
const goes = (s: Kept): Count[] => [
  [s.trips.length, "trip"],
  [s.saved.length, "saved thing"],
  [s.outings.length, "outing"],
];
const stays = (s: Kept): Count[] => [
  [s.history.length + (s.chat.length ? 1 : 0), "conversation"],
  [s.bookings.length, "practice booking"],
  [s.quotes.length, "agency request"],
];
const say = (counts: Count[]) => listOf(counts.filter(([n]) => n > 0).map(([n, one]) => plural(n, one)));

/** What an account can hold, in words: "3 trips and 1 saved thing". Empty when there is nothing. */
export const portable = (s: Kept) => say(goes(s));
/** What only ever lives in this browser. */
export const localOnly = (s: Kept) => say(stays(s));
export const useEverything = () => useAvara((s) => say([...goes(s), ...stays(s)]));
