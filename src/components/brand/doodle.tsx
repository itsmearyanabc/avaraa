"use client";
import type { CSSProperties } from "react";
import { cx } from "@/lib/format";
import { useInView } from "@/hooks";

/* Hand-drawn marks. Each stroke is redrawn three times with small, repeatable wobble. */
const SHAPES = {
  underline: { box: [300, 26], w: 7, d: ["M6 14 C70 6 150 5 292 11", "M40 21 C110 15 190 15 262 19"] },
  scribble: {
    box: [300, 40],
    w: 7,
    d: ["M8 22 C60 6 96 8 84 20 C74 32 120 8 160 12 C190 15 150 32 190 24 C230 16 260 12 292 16"],
  },
  circle: {
    box: [300, 110],
    w: 5,
    d: ["M176 9 C70 0 10 28 9 58 C8 92 92 105 164 101 C244 97 294 76 290 48 C286 20 206 6 132 14"],
  },
  arrow: { box: [120, 90], w: 5, d: ["M8 14 C22 56 58 76 106 66", "M86 48 L108 66 L88 84"] },
  arrowDown: { box: [70, 110], w: 5, d: ["M14 6 C52 22 58 60 38 98", "M16 80 L37 101 L58 82"] },
  arrowLong: {
    box: [220, 70],
    w: 5,
    d: ["M8 50 C50 6 90 6 96 32 C100 54 70 56 74 34 C80 8 150 12 206 40", "M186 22 L209 41 L182 54"],
  },
  star: { box: [60, 60], w: 5, d: ["M30 6 L37 23 L55 25 L41 37 L46 55 L30 45 L14 55 L19 37 L5 25 L23 23 Z"] },
  sparkle: {
    box: [60, 60],
    w: 5,
    d: [
      "M30 6 L30 20",
      "M30 40 L30 54",
      "M6 30 L20 30",
      "M40 30 L54 30",
      "M14 14 L21 21",
      "M39 39 L46 46",
      "M46 14 L39 21",
      "M21 39 L14 46",
    ],
  },
  sun: {
    box: [110, 110],
    w: 5,
    d: [
      "M55 32 C70 32 79 42 78 56 C77 70 68 78 54 78 C40 78 31 68 32 54 C33 41 42 32 55 32",
      "M55 8 L55 20",
      "M55 90 L55 102",
      "M8 55 L20 55",
      "M90 55 L102 55",
      "M22 22 L30 30",
      "M80 80 L88 88",
      "M88 22 L80 30",
      "M30 80 L22 88",
      "M44 58 C48 66 62 66 66 58",
      "M46 47 L46 50",
      "M64 47 L64 50",
    ],
  },
  heart: { box: [60, 54], w: 5, d: ["M30 48 C8 32 4 20 9 12 C15 4 27 7 30 18 C33 7 46 4 51 12 C56 20 52 32 30 48"] },
  wave: {
    box: [160, 30],
    w: 5,
    d: ["M6 18 C16 4 28 4 36 16 C44 28 56 26 64 16 C74 4 86 4 94 16 C102 28 114 26 122 16 C132 6 144 6 154 16"],
  },
  cloud: {
    box: [130, 70],
    w: 5,
    d: ["M28 58 C8 58 6 38 24 34 C24 16 48 10 58 24 C70 8 98 14 98 34 C120 34 122 58 102 58 C78 60 52 58 28 58"],
  },
  cross: { box: [50, 50], w: 6, d: ["M9 9 L41 42", "M41 8 L9 41"] },
  tick: { box: [60, 50], w: 7, d: ["M6 28 L22 43 L54 8"] },
  spiral: {
    box: [90, 90],
    w: 5,
    d: ["M46 46 C52 40 58 50 48 54 C34 58 28 40 42 32 C62 22 76 46 62 62 C42 80 14 62 18 38 C24 12 58 6 76 24"],
  },
  bracket: { box: [40, 160], w: 5, d: ["M8 6 C28 14 18 60 34 80 C18 98 28 146 8 154"] },
} as const;
export type DoodleName = keyof typeof SHAPES;

const wobble = (d: string, seed: number, amp: number) => {
  let n = seed * 97 + 13;
  return d.replace(/-?\d+(\.\d+)?/g, (v) => {
    n = (n * 1103515245 + 12345) % 2147483648;
    return (Number(v) + ((n / 2147483648) * 2 - 1) * amp).toFixed(1);
  });
};

export function Doodle({
  name,
  className,
  colour = "currentColor",
  boil = true,
  draw = true,
  width,
  delay = 0,
  dur,
  stretch,
  crayon,
  style,
  label,
}: {
  name: DoodleName;
  className?: string;
  colour?: string;
  boil?: boolean;
  draw?: boolean;
  width?: number;
  delay?: number;
  dur?: number;
  stretch?: boolean;
  crayon?: boolean;
  style?: CSSProperties;
  label?: string;
}) {
  const [ref, seen, drawn] = useInView<SVGSVGElement>({ margin: "0px 0px -8% 0px" }),
    s = SHAPES[name],
    variants = boil ? [0, 1, 2] : [0];
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${s.box[0]} ${s.box[1]}`}
      preserveAspectRatio={stretch ? "none" : undefined}
      className={cx("scene overflow-visible pointer-events-none", draw && "doodle", className)}
      data-live={seen}
      data-in={drawn}
      data-stretch={stretch ? "" : undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      stroke={colour}
      strokeWidth={width ?? s.w}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ "--delay": `${delay}s`, "--dur": dur ? `${dur}s` : undefined, ...style } as CSSProperties}
    >
      <g className={boil ? "boil" : undefined} filter={crayon ? "url(#crayon)" : undefined}>
        {variants.map((v) => (
          <g key={v} className="loop">
            {s.d.map((d, i) => (
              <path
                key={i}
                d={wobble(d, v * 7 + i + 1, v ? 1.3 : 0.4)}
                pathLength={stretch ? undefined : 1}
                vectorEffect={stretch ? "non-scaling-stroke" : undefined}
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Shared SVG filter that eats small gaps out of a stroke, like wax crayon on rough paper. Mounted once in the layout. */
export function CrayonDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="crayon" x="-5%" y="-20%" width="110%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9 0.7" numOctaves="2" seed="4" result="n" />
        <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.1" result="m" />
        <feComposite in="SourceGraphic" in2="m" operator="in" result="c" />
        <feDisplacementMap in="c" in2="n" scale="2.4" />
      </filter>
    </svg>
  );
}
