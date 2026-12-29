"use client";
import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cities } from "@/data/cities";
import { km } from "@/lib/geo";
import { useAvara } from "@/store";

/** Finds the closest covered city. Asks in our own words before the browser does, and never stores the position. */
export function Locate({ onCity }: { onCity: (id: string) => void }) {
  const allowed = useAvara((s) => s.privacy.location),
    setPrivacy = useAvara((s) => s.setPrivacy),
    toast = useAvara((s) => s.toast),
    [asking, setAsking] = useState(false),
    [busy, setBusy] = useState(false);
  const find = () => {
    if (!("geolocation" in navigator)) return toast("This browser can't share a location. Pick a city instead.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const near = [...cities].sort(
          (a, b) =>
            km(a.coords, [coords.latitude, coords.longitude]) - km(b.coords, [coords.latitude, coords.longitude]),
        )[0];
        setBusy(false);
        onCity(near.id);
        toast(`${near.name} is the closest city we cover`);
      },
      () => {
        setBusy(false);
        toast("Couldn't get your location. Pick a city instead.");
      },
      { maximumAge: 600_000, timeout: 9000 },
    );
  };
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => (allowed ? find() : setAsking(true))}
        className="btn-ghost text-teal"
      >
        <LocateFixed size={18} strokeWidth={2.4} aria-hidden /> {busy ? "Looking..." : "Near me"}
      </button>
      <Dialog open={asking} onClose={() => setAsking(false)} title="Use your location?">
        <p>
          We only work out which of our cities is closest to you. The position stays in this browser, isn&rsquo;t saved
          and isn&rsquo;t sent anywhere.
        </p>
        <p className="mt-2 text-ink-soft">You can switch this off in privacy settings.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            onClick={() => {
              setPrivacy({ location: true });
              setAsking(false);
              find();
            }}
          >
            Find my city
          </Button>
          <Button look="ghost" onClick={() => setAsking(false)}>
            I&rsquo;ll pick one
          </Button>
        </div>
      </Dialog>
    </>
  );
}
