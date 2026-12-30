"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useMedia } from "@/hooks";

/** Chrome's own "add this site to your phone" window. No other browser lets a page open it. */
type InstallOffer = Event & { prompt: () => Promise<unknown> };

/** Puts the website on the phone's home screen, which works today, while the apps don't exist yet. */
export function HomeScreen() {
  const [offer, setOffer] = useState<InstallOffer | null>(null),
    already = useMedia("(display-mode: standalone)");

  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallOffer);
    };
    window.addEventListener("beforeinstallprompt", keep);
    return () => window.removeEventListener("beforeinstallprompt", keep);
  }, []);

  if (already) return null;
  return (
    <div className="mt-9 max-w-xl border-t-2 border-dashed border-teal/30 pt-6">
      <h3 className="h-sm text-teal">Can&rsquo;t wait? This website fits on your home screen today.</h3>
      {offer ? (
        <Button
          look="teal"
          small
          className="mt-4"
          onClick={async () => {
            await offer.prompt();
            // The browser lets each offer be used once, whatever the answer was.
            setOffer(null);
          }}
        >
          Add Avara to my home screen
        </Button>
      ) : (
        <ul className="mt-2 grid gap-1 text-teal">
          <li>
            <b>iPhone:</b> tap Share, then Add to Home Screen.
          </li>
          <li>
            <b>Android:</b> open the browser menu, then Add to Home screen.
          </li>
        </ul>
      )}
    </div>
  );
}
