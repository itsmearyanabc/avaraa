"use client";
import { Share2 } from "lucide-react";
import { useAvara } from "@/store";
import { cx } from "@/lib/format";

/** Uses the device share sheet when there is one, otherwise copies the link. */
export function ShareButton({
  title,
  className,
  label = "Share",
}: {
  title: string;
  className?: string;
  label?: string;
}) {
  const toast = useAvara((s) => s.toast);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches)
        return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("Couldn't copy the link. Copy it from the address bar instead.");
    }
  };
  return (
    <button type="button" onClick={share} className={cx("btn btn-paper btn-sm", className)}>
      <Share2 size={17} strokeWidth={2.4} aria-hidden /> {label}
    </button>
  );
}
