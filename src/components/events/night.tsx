import type { ReactNode } from "react";
import { Art, Strip } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Scene } from "@/components/brand/scene";
import { cx } from "@/lib/format";

const STARS = [
  ["55%", "7rem", 24, 0],
  ["70%", "3.5rem", 20, 0.8],
  ["76%", "13rem", 26, 0.3],
  ["95%", "5rem", 22, 1.2],
] as const;

/** Midnight setting shared by the event pages: glow, moon, a few pencil stars, and a crowd along the bottom. */
export function Night({
  children,
  className,
  moon = true,
}: {
  children: ReactNode;
  className?: string;
  moon?: boolean;
}) {
  return (
    <div
      className={cx(
        "on-dark grain relative isolate overflow-x-clip bg-teal pt-12 pb-44 text-ivory lg:pt-16 lg:pb-64",
        className,
      )}
    >
      <Scene className="pointer-events-none absolute inset-0 -z-[1] overflow-clip" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(38rem_28rem_at_84%_7rem,rgb(255_214_90/.24),transparent_70%),radial-gradient(60rem_26rem_at_50%_100%,rgb(204_251_72/.2),transparent_72%)]" />
        {moon && <Art name="moon" sizes="200px" className="absolute top-14 right-[9%] hidden w-40 lg:block" />}
        {moon &&
          STARS.map(([left, top, w, d]) => (
            <span
              key={left}
              className="loop a-twinkle absolute text-sun max-lg:hidden"
              style={{ left, top, width: w, "--delay": `${-d}s` } as React.CSSProperties}
            >
              <Doodle name="star" boil={false} draw={false} className="w-full" />
            </span>
          ))}
        <Strip name="skyline" tile={1100} still className="bottom-14 h-36 opacity-60 lg:bottom-20 lg:h-52" />
        <Strip name="crowd" tile={900} still className="bottom-0 h-24 lg:h-36" />
      </Scene>
      {children}
    </div>
  );
}
