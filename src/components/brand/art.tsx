import Image from "next/image";
import type { CSSProperties } from "react";
import dims from "@/data/art.generated.json";
import { cx } from "@/lib/format";
import { asset } from "@/lib/site";

export type ArtName = keyof typeof dims;

/** A paper-studio illustration. Decorative by default, so it is hidden from assistive tech unless alt is given. */
export function Art({
  name,
  className,
  alt = "",
  sizes = "320px",
  eager,
  style,
}: {
  name: ArtName;
  className?: string;
  alt?: string;
  sizes?: string;
  eager?: boolean;
  style?: CSSProperties;
}) {
  const [w, h] = dims[name];
  return (
    <Image
      src={`/illustrations/${name}.webp`}
      width={w}
      height={h}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cx("pointer-events-none select-none", className)}
      style={style}
    />
  );
}

/** Tiled, optionally drifting strip of artwork: waves, crowds, skylines. */
export function Strip({
  name,
  tile = 1200,
  dur = 40,
  reverse,
  className,
  still,
  style,
}: {
  name: ArtName;
  tile?: number;
  dur?: number;
  reverse?: boolean;
  className?: string;
  still?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div className={cx("strip", className)} style={{ "--tile": `${tile}px`, ...style } as CSSProperties} aria-hidden>
      <i
        className={still ? undefined : "loop a-tide"}
        style={
          {
            backgroundImage: `url(${asset(`/illustrations/${name}.webp`)})`,
            "--dur": `${dur}s`,
            "--steps": dur * 8,
            animationDirection: reverse ? "reverse" : undefined,
          } as CSSProperties
        }
      />
    </div>
  );
}

export type EdgeColour = "ivory" | "teal" | "sand" | "sun" | "ocean" | "sunset" | "sky" | "lime" | "white" | "dusk";
/** Torn paper seam. Place as the first child of a section so the sheet overlaps the one above. */
export function Edge({ colour, className, flip }: { colour: EdgeColour; className?: string; flip?: boolean }) {
  return (
    <div
      aria-hidden
      className={cx("edge defer absolute inset-x-0 bottom-full z-10", className)}
      style={
        {
          "--torn": `url(${asset(`/illustrations/edge-${colour}.webp`)})`,
          "--shift": flip ? "-640px" : undefined,
        } as CSSProperties
      }
    />
  );
}

/** Torn edge hanging below a sheet, such as the navigation. */
export function Drop({ colour, className }: { colour: "teal" | "ivory" | "white"; className?: string }) {
  return (
    <div
      aria-hidden
      className={cx("edge edge-drop absolute inset-x-0 top-full -z-10", className)}
      style={{ "--torn": `url(${asset(`/illustrations/drop-${colour}.webp`)})` } as CSSProperties}
    />
  );
}

export function Tape({
  colour = "sun",
  className,
  style,
}: {
  colour?: "lime" | "sunset" | "ocean" | "sun";
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={cx("tape", className)}
      style={{ backgroundImage: `url(${asset(`/illustrations/tape-${colour}.webp`)})`, ...style }}
    />
  );
}
