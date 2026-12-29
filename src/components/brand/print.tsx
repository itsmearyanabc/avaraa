import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { photo } from "@/data/photos";
import { cx } from "@/lib/format";
import { Tape } from "./art";

/** Bare photograph with blur-up, credit metadata and correct sizing. */
export function Photo({
  id,
  alt,
  sizes,
  className,
  preload,
  fill = true,
  position,
}: {
  id: string;
  alt?: string;
  sizes: string;
  className?: string;
  preload?: boolean;
  fill?: boolean;
  position?: string;
}) {
  const p = photo(id);
  return (
    <Image
      src={p.src}
      alt={alt ?? p.alt}
      {...(fill ? { fill: true } : { width: p.width, height: p.height })}
      sizes={sizes}
      preload={preload}
      fetchPriority={preload ? "high" : undefined}
      placeholder="blur"
      blurDataURL={p.blur}
      className={cx(fill && "object-cover", className)}
      style={{ objectPosition: position ?? p.focus }}
    />
  );
}

/** A physical photo print: white border, slight tilt, optional tape and handwritten caption. */
export function Print({
  id,
  alt,
  ratio = "4/3",
  tilt = 0,
  tape,
  caption,
  sizes,
  className,
  preload,
  children,
}: {
  id: string;
  alt?: string;
  ratio?: string;
  tilt?: number;
  tape?: "lime" | "sunset" | "ocean" | "sun";
  caption?: ReactNode;
  sizes: string;
  className?: string;
  preload?: boolean;
  children?: ReactNode;
}) {
  return (
    <figure
      className={cx("photo relative", !caption && !children && "pb-[0.6rem]", className)}
      style={{ rotate: `${tilt}deg` } as CSSProperties}
    >
      {tape && <Tape colour={tape} className="-top-4 left-1/2 -ml-13" style={{ rotate: `${-tilt * 1.6 - 2}deg` }} />}
      <div className="photo-img" style={{ aspectRatio: ratio }}>
        <Photo id={id} alt={alt} sizes={sizes} preload={preload} />
      </div>
      {caption && <figcaption className="hand px-1 pt-2 pb-2.5 text-lg text-teal">{caption}</figcaption>}
      {children}
    </figure>
  );
}
