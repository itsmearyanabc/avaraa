"use client";
import { useEffect, useState } from "react";
import { Copy, MessageSquareText, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SwitchRow } from "@/components/ui/form";
import { useMedia } from "@/hooks";
import { useTripEditor } from "@/hooks/use-trip-editor";
import { tripText } from "@/lib/export";
import { packTrip, shareUrl } from "@/lib/share";
import { useAvara } from "@/store";
import type { Trip } from "@/types";

/** Two ways to share: a link that carries the plan, or the plan as a message. */
export function ShareDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const allowed = useAvara((s) => s.privacy.shareTripsByLink),
    setPrivacy = useAvara((s) => s.setPrivacy),
    toast = useAvara((s) => s.toast),
    edit = useTripEditor(trip.id),
    touch = useMedia("(pointer: coarse)");
  const [link, setLink] = useState("");
  useEffect(() => {
    if (!open || !allowed) return;
    let live = true;
    void packTrip(trip).then((c) => {
      if (live) setLink(shareUrl(c));
    });
    return () => {
      live = false;
    };
  }, [open, allowed, trip]);
  const copy = async (text: string, said: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(said);
    } catch {
      toast("Copying is blocked in this browser. Select the text and copy it instead.");
    }
  };
  const mark = () => {
    if (!trip.shared) edit((t) => ({ ...t, shared: true }));
  };
  const send = async () => {
    try {
      await navigator.share({ title: trip.title, url: link });
      mark();
    } catch {
      /* The share sheet was closed. */
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Get everyone on board">
      <div className="border-b border-dashed border-line pb-2">
        <SwitchRow
          label="Allow a share link"
          hint="Anyone with it can see the days, places and estimate. Your notes, packing list and budget limit stay with you."
          checked={allowed}
          onChange={(v) => setPrivacy({ shareTripsByLink: v })}
        />
      </div>
      {allowed && link && (
        <div className="mt-5">
          <label htmlFor="trip-link" className="font-semibold">
            Trip link
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="trip-link"
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
              className="field min-w-0 flex-1 truncate"
            />
            <Button
              small
              onClick={() => {
                void copy(link, "Trip link copied");
                mark();
              }}
            >
              <Copy size={17} strokeWidth={2.4} aria-hidden /> Copy
            </Button>
          </div>
          {touch && typeof navigator !== "undefined" && "share" in navigator && (
            <Button look="teal" small className="mt-3" onClick={send}>
              <Send size={17} strokeWidth={2.4} aria-hidden /> Send it
            </Button>
          )}
          <p className="mt-2.5 text-[0.9375rem] text-ink-soft">
            The plan travels inside the link, so it&rsquo;s a copy from this moment. It can&rsquo;t be updated or taken
            back once sent.
          </p>
        </div>
      )}
      <div className="mt-6">
        <h3 className="font-semibold">Or drop it in the group chat</h3>
        <pre
          className="ruled mt-2 max-h-52 overflow-y-auto bg-paper px-4 py-1 font-sans text-[0.9375rem]/[2rem] whitespace-pre-wrap"
          tabIndex={0}
          aria-label="Trip as text"
        >
          {tripText(trip)}
        </pre>
        <Button
          look="paper"
          small
          className="mt-3"
          onClick={() => void copy(tripText(trip), "Copied. Now make them reply.")}
        >
          <MessageSquareText size={17} strokeWidth={2.4} aria-hidden /> Copy as text
        </Button>
      </div>
    </Dialog>
  );
}
