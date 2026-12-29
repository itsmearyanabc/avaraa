"use client";
import { useId, type ReactNode } from "react";
import { FlightPath } from "@/components/brand/flight";
import { cx } from "@/lib/format";

const SHEET = "M14 34 L130 14 L246 34 L362 14 L478 34 V304 L362 284 L246 304 L130 284 L14 304 Z";
const PANELS = [14, 130, 246, 362];
const TRAILS = [
  "M14 210 C90 170 150 250 246 200 S400 130 478 168",
  "M60 34 C80 120 40 190 96 300",
  "M300 20 C280 100 340 170 316 290",
  "M14 110 C120 80 200 140 300 96 S430 60 478 84",
];

/** A paper map with four creases. The shading on each panel is what makes it read as folded. */
export function FoldedMap({ className, children }: { className?: string; children?: ReactNode }) {
  const id = useId();
  return (
    <div className={cx("relative", className)}>
      <svg viewBox="0 0 492 318" aria-hidden className="block h-auto w-full overflow-visible">
        <defs>
          <clipPath id={`${id}c`}>
            <path d={SHEET} />
          </clipPath>
          <linearGradient id={`${id}a`}>
            <stop offset="0" stopColor="#014046" stopOpacity="0.17" />
            <stop offset="0.55" stopColor="#014046" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={`${id}b`}>
            <stop offset="0.3" stopColor="#fff" stopOpacity="0.4" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={SHEET} fill="#062628" opacity="0.18" transform="translate(3 9)" />
        <g clipPath={`url(#${id}c)`}>
          <rect width="492" height="318" fill="#f8efcf" />
          <path
            d="M-10 -10 H150 C130 40 180 70 120 110 C70 140 96 200 40 226 C10 240 0 270 -10 330 Z"
            fill="#8fdfe0"
            stroke="#fffdf3"
            strokeWidth="6"
          />
          <path
            d="M356 190 C400 170 462 196 448 236 C436 270 366 268 350 236 C342 214 342 198 356 190 Z"
            fill="#8fdfe0"
            stroke="#fffdf3"
            strokeWidth="5"
          />
          <path
            d="M196 220 C230 206 268 222 262 250 C254 276 206 274 192 254 C184 240 186 226 196 220 Z M392 56 C424 44 456 62 446 88 C436 110 392 106 384 86 C380 72 384 60 392 56 Z"
            fill="#b9d98a"
          />
          <g fill="none" stroke="#e0cd98" strokeWidth="9">
            {TRAILS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g fill="none" stroke="#fffdf3" strokeWidth="6">
            {TRAILS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g fill="none" stroke="#cbb981" strokeWidth="2">
            {[1, 0.66, 0.34].map((k) => (
              <path
                key={k}
                transform={`translate(204 118) scale(${k})`}
                vectorEffect="non-scaling-stroke"
                d="M-44 4 C-40 -26 -12 -34 10 -30 C36 -26 48 -10 44 10 C38 32 14 34 -8 30 C-30 28 -46 26 -44 4 Z"
              />
            ))}
          </g>
          {PANELS.map((x, i) => (
            <rect key={x} x={x} y="0" width="116" height="318" fill={`url(#${id}${i % 2 ? "b" : "a"})`} />
          ))}
        </g>
      </svg>
      {children}
    </div>
  );
}

const ROUTE = "M52 238 C96 130 150 268 214 178 S316 92 356 150 S420 120 446 74";

/** Shown while a plan is being prepared. The message always describes the step that is actually running. */
export function MapLoader({ status, className, small }: { status: string; className?: string; small?: boolean }) {
  return (
    <div className={cx("mx-auto text-center", small ? "max-w-[15rem]" : "max-w-md", className)}>
      <FoldedMap>
        <span aria-hidden className="absolute top-[74%] left-[10.5%] size-3 -translate-x-1/2 rounded-full bg-teal" />
        <FlightPath
          loop
          d={ROUTE}
          box={[492, 318]}
          plane={small ? 104 : 82}
          dur={3.4}
          delay={0}
          stroke={small ? 8 : 5.5}
          dash={small ? "2 20" : "2 15"}
          className="absolute inset-0 size-full"
        />
      </FoldedMap>
      <p role="status" className={cx("hand mt-3 text-teal", small ? "text-lg" : "text-2xl")}>
        {status}
      </p>
    </div>
  );
}
