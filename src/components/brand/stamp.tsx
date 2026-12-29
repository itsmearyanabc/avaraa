import { useId } from "react";
import { cx } from "@/lib/format";

/** Rubber stamp in the spirit of a passport page. Decorative unless a label is supplied. */
export function PassportStamp({
  top,
  bottom,
  middle = "आवारा",
  sub,
  className,
  colour = "#0a6f6c",
  tilt = -12,
}: {
  top: string;
  bottom: string;
  middle?: string;
  sub?: string;
  className?: string;
  colour?: string;
  tilt?: number;
}) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 200 200"
      className={cx("pointer-events-none select-none", className)}
      style={{ rotate: `${tilt}deg` }}
      aria-hidden
      fill="none"
      stroke={colour}
      filter="url(#crayon)"
      opacity={0.82}
    >
      <path id={`${id}a`} d="M100 100 m-70 0 a70 70 0 0 1 140 0" stroke="none" />
      <path id={`${id}b`} d="M100 100 m-81 0 a81 81 0 0 0 162 0" stroke="none" />
      <circle cx="100" cy="100" r="94" strokeWidth="4" />
      <circle cx="100" cy="100" r="60" strokeWidth="2.5" strokeDasharray="5 4" />
      <g fill={colour} stroke="none" fontWeight="800" fontFamily="var(--font-dm)" fontSize="17" letterSpacing="2.4">
        <text textAnchor="middle">
          <textPath href={`#${id}a`} startOffset="50%">
            {top}
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#${id}b`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
        <text
          x="100"
          y={sub ? 104 : 112}
          textAnchor="middle"
          fontSize={middle.length > 7 ? 24 : 34}
          letterSpacing="0"
          fontFamily="var(--font-kalam)"
        >
          {middle}
        </text>
        {sub && (
          <text x="100" y="126" textAnchor="middle" fontSize="13" letterSpacing="1.5">
            {sub}
          </text>
        )}
      </g>
    </svg>
  );
}

/** Wavy cancellation lines for postcards. */
export const Postmark = ({ className, colour = "#014046" }: { className?: string; colour?: string }) => (
  <svg
    viewBox="0 0 150 60"
    className={cx("pointer-events-none", className)}
    aria-hidden
    fill="none"
    stroke={colour}
    strokeWidth="2.4"
    opacity="0.5"
    filter="url(#crayon)"
  >
    {[8, 20, 32, 44].map((y) => (
      <path key={y} d={`M4 ${y} q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0`} />
    ))}
  </svg>
);
