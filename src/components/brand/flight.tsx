"use client";
import { useEffect, useId, useRef } from "react";
import { cx } from "@/lib/format";
import { useInView, useStill } from "@/hooks";
import { asset } from "@/lib/site";

/** Where a route begins and which way it points, read from the path so the plane is in place before any script runs. */
function takeOff(d: string) {
  const [x, y, nextX, nextY] = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return `translate(${x} ${y}) rotate(${((Math.atan2(nextY - y, nextX - x) * 180) / Math.PI + 14).toFixed(1)})`;
}

/**
 * The Avara aeroplane flying a hand-dotted route.
 * - Uncontrolled: flies once when it scrolls into view.
 * - Controlled: pass `progress` (0..1) to tie it to trip generation or scroll.
 * Position updates are quantised to 12 fps so it matches the stop-motion artwork.
 */
export function FlightPath({
  d,
  box,
  className,
  plane = 90,
  dur = 4.2,
  delay = 0.3,
  progress,
  colour = "#ff7248",
  dash = "2 15",
  stroke = 5,
  loop,
  start = 0,
}: {
  d: string;
  box: [number, number];
  className?: string;
  plane?: number;
  dur?: number;
  delay?: number;
  progress?: number;
  colour?: string;
  dash?: string;
  stroke?: number;
  loop?: boolean;
  start?: number;
}) {
  const id = useId(),
    path = useRef<SVGPathElement>(null),
    mask = useRef<SVGPathElement>(null),
    craft = useRef<SVGGElement>(null),
    [ref, seen] = useInView<SVGSVGElement>({ once: !loop }),
    still = useStill(),
    played = useRef(false);

  useEffect(() => {
    const p = path.current,
      m = mask.current,
      c = craft.current;
    if (!p || !m || !c) return;
    const L = p.getTotalLength();
    const put = (t: number) => {
      const a = p.getPointAtLength(L * t),
        b = p.getPointAtLength(Math.min(L, L * t + 4)),
        z = p.getPointAtLength(Math.max(0, L * t - 4));
      m.style.strokeDashoffset = String(1 - t);
      // The artwork already points about 14 degrees up, so add that back before following the tangent.
      c.setAttribute(
        "transform",
        `translate(${a.x} ${a.y}) rotate(${(Math.atan2(b.y - z.y, b.x - z.x) * 180) / Math.PI + 14})`,
      );
    };
    if (progress !== undefined) return put(Math.min(1, Math.max(0, progress)));
    if (still) return put(1);
    if (!seen || (played.current && !loop)) return put(played.current ? 1 : start);
    let raf = 0,
      last = -1;
    const t0 = performance.now() + delay * 1000;
    const ease = (x: number) => 1 - Math.pow(1 - x, 2.4);
    const tick = (now: number) => {
      let x = (now - t0) / (dur * 1000);
      if (loop) x = x < 0 ? 0 : x % 1.12;
      const f = Math.floor(((now - t0) / 1000) * 12);
      if (f !== last) {
        last = f;
        put(start + (1 - start) * (loop ? Math.min(1, x) : ease(Math.min(1, Math.max(0, x)))));
      }
      if (loop || x < 1) raf = requestAnimationFrame(tick);
      else {
        put(1);
        played.current = true;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, still, progress, dur, delay, loop, d, start]);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${box[0]} ${box[1]}`}
      className={cx("pointer-events-none overflow-visible", className)}
      aria-hidden
      fill="none"
    >
      <mask id={id} maskUnits="userSpaceOnUse" x={-50} y={-50} width={box[0] + 100} height={box[1] + 100}>
        <path
          ref={mask}
          d={d}
          pathLength={1}
          stroke="#fff"
          strokeWidth={stroke * 4}
          strokeDasharray="1"
          strokeDashoffset={progress === undefined ? 1 - start : 1 - progress}
        />
      </mask>
      <path
        ref={path}
        d={d}
        stroke={colour}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={dash}
        mask={`url(#${id})`}
      />
      <g ref={craft} transform={takeOff(d)}>
        <image
          href={asset("/illustrations/plane.webp")}
          width={plane}
          height={plane * 0.89}
          x={-plane * 0.45}
          y={-plane * 0.45}
        />
      </g>
    </svg>
  );
}
