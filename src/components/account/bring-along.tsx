"use client";
import { portable } from "@/hooks/use-account";
import { useAvara } from "@/store";
import { Tick } from "./tick";

/**
 * Asks whether what is already in this browser should go into the account. Says nothing when there is nothing to move, or
 * when it belongs to an account already.
 */
export function BringAlong({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const what = useAvara((s) => (s.hydrated && !s.account ? portable(s) : ""));
  if (!what) return null;
  return (
    <Tick
      checked={value}
      onChange={(e) => onChange(e.target.checked)}
      hint="If that's someone else's, untick this. It'll be back here when you sign out."
    >
      Bring along what&rsquo;s in this browser: {what}.
    </Tick>
  );
}
