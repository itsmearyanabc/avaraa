"use client";
import { Tick } from "./tick";

/** Asks whether visits may be counted. Never ticked for anyone, and saying no changes nothing about the account. */
export function CountMe({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Tick
      checked={value}
      onChange={(e) => onChange(e.target.checked)}
      hint="We note the days you come by, and where and when your trips go. You can stop it in settings, and then we delete the notes."
    >
      Count my visits, so Avara can see what helps. Only if you like.
    </Tick>
  );
}
