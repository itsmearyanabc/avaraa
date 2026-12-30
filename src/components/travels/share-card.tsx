"use client";
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Choices } from "@/components/ui/form";
import type { Shape, Subject } from "@/lib/share-card";
import { useAvara } from "@/store";

const SHAPES: { id: Shape; label: string }[] = [
    { id: "story", label: "Story, 9:16" },
    { id: "post", label: "Post, 4:5" },
  ],
  slug = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "card";

/** A picture to post. It is drawn on this device, and only leaves it when the person sends it somewhere. */
function Card({ subject }: { subject: Subject }) {
  const toast = useAvara((s) => s.toast),
    [shape, setShape] = useState<Shape>("story"),
    [own, setOwn] = useState<ImageBitmap>(),
    [card, setCard] = useState<{ file: File; url: string; shape: Shape }>(),
    [fault, setFault] = useState<string>(),
    [again, setAgain] = useState(0),
    pick = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true,
      url = "";
    import("@/lib/share-card")
      .then(({ drawCard }) => drawCard(subject, shape, own))
      .then((b) => {
        if (!live) return;
        const file = new File([b], `avara-${slug(subject.title)}-${shape}.png`, { type: "image/png" });
        url = URL.createObjectURL(file);
        setCard({ file, url, shape });
        setFault(undefined);
      })
      .catch(() => live && setFault("We couldn't draw the card. Check your connection and try again."));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [subject, shape, own, again]);

  const choose = async (f?: File) => {
    if (!f) return;
    try {
      setOwn(await createImageBitmap(f));
    } catch {
      toast("This browser can't open that picture. Try a JPG or PNG.");
    }
  };
  const canSend = !!card && !!navigator.canShare?.({ files: [card.file] });
  const send = async () => {
    try {
      await navigator.share({ files: [card!.file] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("Sharing is blocked here. Save the picture instead.");
    }
  };
  const save = () => {
    const a = document.createElement("a");
    a.href = card!.url;
    a.download = card!.file.name;
    a.click();
    toast("Picture saved");
  };
  const ready = card?.shape === shape;
  return (
    <div className="grid gap-6 sm:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="flex h-[19rem] items-center justify-center sm:h-[27rem]" aria-busy={!ready && !fault}>
        {ready ? (
          // The picture only exists in this browser, so there is nothing for next/image to resize.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.url}
            alt={`Card: ${subject.title}`}
            className="h-auto max-h-[19rem] w-auto sm:max-h-[27rem] max-w-full rounded-[4px_7px_5px_8px] shadow-[0_14px_26px_-14px_rgb(6_38_40/.8)]"
          />
        ) : fault ? (
          <div className="text-center">
            <p role="alert" className="font-semibold text-sunset-deep">
              {fault}
            </p>
            <Button small look="paper" className="mt-4" onClick={() => setAgain((n) => n + 1)}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="skeleton h-full w-[10.7rem] sm:w-full">
            <span className="sr-only" role="status">
              Drawing your card
            </span>
          </div>
        )}
      </div>
      <div className="space-y-6">
        <Choices legend="Shape" options={SHAPES} value={shape} onChange={setShape} />
        {subject.kind === "trip" && (
          <div>
            <p className="mb-2 font-semibold">Photo</p>
            <input
              ref={pick}
              type="file"
              accept="image/*"
              aria-label="Choose a photo of yours"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                void choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button small look="paper" onClick={() => pick.current?.click()}>
                <ImagePlus size={18} strokeWidth={2.4} aria-hidden /> {own ? "Change it" : "Use my own"}
              </Button>
              {own && (
                <button type="button" className="btn-ghost text-teal" onClick={() => setOwn(undefined)}>
                  Go back to ours
                </button>
              )}
            </div>
            <p className="mt-2 text-[0.9375rem] text-ink-soft">Your photo stays on this device.</p>
          </div>
        )}
        <div className="flex flex-wrap gap-3 border-t-2 border-dashed border-line pt-5">
          {canSend && (
            <Button onClick={() => void send()} disabled={!ready}>
              <Send size={18} strokeWidth={2.4} aria-hidden /> Share
            </Button>
          )}
          <Button look={canSend ? "paper" : "primary"} onClick={save} disabled={!ready}>
            <Download size={18} strokeWidth={2.4} aria-hidden /> Save picture
          </Button>
        </div>
        <p className="text-[0.9375rem] text-ink-soft">
          {canSend
            ? "Pick Instagram or WhatsApp in the list that opens. If they aren't there, save the picture and post it from the app."
            : "Save it, then post it from Instagram or WhatsApp on your phone."}
        </p>
      </div>
    </div>
  );
}

export const ShareCard = ({ subject, onClose }: { subject: Subject | null; onClose: () => void }) => (
  <Dialog open={!!subject} onClose={onClose} title="Something to post" className="sm:max-w-2xl!">
    {subject && <Card subject={subject} />}
  </Dialog>
);
