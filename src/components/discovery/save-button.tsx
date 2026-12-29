"use client";
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { useSaved } from "@/hooks";
import { cx } from "@/lib/format";
import type { SavedItem } from "@/types";

/** Bookmark toggle. Sits above a card's stretched link, so it never triggers navigation. */
export function SaveButton({
  item,
  className,
  bare,
}: {
  item: Omit<SavedItem, "at">;
  className?: string;
  bare?: boolean;
}) {
  const [on, toggle] = useSaved(item),
    [beats, setBeats] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Save ${item.title}`}
      onClick={() => {
        setBeats((b) => b + 1);
        toggle();
      }}
      className={cx(
        "icon-btn relative z-10",
        !bare && "bg-paper text-teal shadow-[0_1px_0_#d3c69a,0_4px_10px_-3px_rgb(6_38_40/.45)] hover:bg-ivory!",
        className,
      )}
    >
      <Bookmark
        key={beats}
        size={21}
        strokeWidth={2.3}
        fill={on ? "var(--color-lime)" : "none"}
        className={beats ? "a-pop" : undefined}
        aria-hidden
      />
    </button>
  );
}
