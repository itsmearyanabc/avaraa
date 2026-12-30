import { Art } from "@/components/brand/art";
import { cx } from "@/lib/format";
import type { Earned } from "@/lib/travels";

const EDGE = Array.from({ length: 121 }, (_, i) => {
  const a = (i / 120) * Math.PI * 2,
    r = 95 * (1 + 0.022 * Math.cos(a * 20));
  return `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
}).join("L");

/** A cloth patch for a backpack. One that isn't earned yet is only its stitching. */
export const BadgePatch = ({ badge: b, className }: { badge: Earned; className?: string }) => (
  <div className={cx("relative aspect-square", className)}>
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={cx("absolute inset-0 size-full", b.by && "drop-shadow-[0_7px_8px_rgb(6_38_40/.32)]")}
    >
      {b.by ? (
        <>
          <path d={`M${EDGE}Z`} fill={b.colour} />
          <circle cx="100" cy="100" r="85" fill="none" stroke="#fffdf3" strokeWidth="2" strokeDasharray="6 4" />
        </>
      ) : (
        <circle cx="100" cy="100" r="88" fill="none" stroke="#a99a68" strokeWidth="2.5" strokeDasharray="7 7" />
      )}
    </svg>
    <Art
      name={b.art}
      sizes="140px"
      className={cx("absolute inset-[21%] size-[58%] object-contain", !b.by && "opacity-30 grayscale")}
    />
  </div>
);
