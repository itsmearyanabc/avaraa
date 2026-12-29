"use client";
import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/lib/format";
import { useInView } from "@/hooks";

/** Runs its .loop animations only while it is on screen. `eager` is for scenes that are there when the page opens. */
export function Scene({ className, eager, ...p }: ComponentPropsWithoutRef<"div"> & { eager?: boolean }) {
  const [ref, live] = useInView<HTMLDivElement>({ margin: "80px" });
  return <div ref={ref} data-live={live} className={cx("scene", !eager && "defer", className)} {...p} />;
}

/** Plays a one-time entrance when scrolled to. Content stays visible without JavaScript. */
export function Reveal({
  className,
  kind = "rise",
  delay = 0,
  from,
  style,
  ...p
}: ComponentPropsWithoutRef<"div"> & { kind?: "rise" | "drop"; delay?: number; from?: number }) {
  const [ref, seen] = useInView<HTMLDivElement>({ once: true, margin: "0px 0px -10% 0px" });
  return (
    <div
      ref={ref}
      className={cx("reveal", seen && (kind === "drop" ? "a-drop" : "a-rise"), className)}
      data-seen={seen}
      style={
        {
          "--delay": `${delay}s`,
          "--from": from !== undefined ? `${from}deg` : undefined,
          ...style,
        } as React.CSSProperties
      }
      {...p}
    />
  );
}
