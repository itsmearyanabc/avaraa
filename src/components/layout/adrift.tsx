"use client";
import type { ReactNode } from "react";
import { Art, Strip } from "@/components/brand/art";
import { FlightPath } from "@/components/brand/flight";
import { Scene } from "@/components/brand/scene";

/** A small boat, a lot of sea. Used when a page is missing or breaks. */
export function Adrift({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  return (
    <div className="grain relative isolate flex min-h-[42rem] flex-col overflow-x-clip bg-sky lg:min-h-[48rem]">
      <div className="wrap relative z-10 pt-16 lg:pt-20">
        <h1 className="h-xl max-w-[13ch] text-teal">{title}</h1>
        <p className="mt-4 max-w-md text-lg">{children}</p>
        <div className="mt-7 flex flex-wrap gap-3">{action}</div>
      </div>
      <Scene aria-hidden className="pointer-events-none absolute inset-0 -z-[1] overflow-clip">
        <Art name="sun" eager sizes="220px" className="absolute top-20 right-[9%] w-28 max-md:hidden lg:w-48" />
        <Art name="cloud-2" sizes="260px" className="loop a-drift absolute top-52 right-[26%] w-40 max-lg:hidden" />
        <FlightPath
          d="M20 190 C130 40 240 230 330 120 S470 20 600 78"
          box={[620, 240]}
          plane={70}
          dur={4.4}
          className="absolute right-[2%] bottom-56 w-[min(38rem,90%)] max-md:hidden"
        />
        <Strip name="wave-1" tile={1200} dur={44} className="bottom-24 h-36 lg:bottom-32" />
        <Art
          name="boat"
          eager
          sizes="240px"
          className="loop a-bob absolute bottom-28 left-[56%] w-36 lg:bottom-36 lg:w-52"
        />
        <Strip name="wave-3" tile={1200} dur={30} reverse className="bottom-6 h-36 lg:bottom-10" />
        <Strip name="wave-4" tile={1200} dur={24} className="-bottom-4 h-32" />
      </Scene>
    </div>
  );
}
