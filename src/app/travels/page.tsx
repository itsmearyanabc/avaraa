import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { FlightPath } from "@/components/brand/flight";
import { PageHead } from "@/components/layout/page-head";
import { TravelsView } from "@/components/travels/travels-view";

export const metadata: Metadata = { title: "Trips so far", robots: { index: false } };

export default function TravelsPage() {
  return (
    <>
      <PageHead
        title="Trips so far"
        lead="Where you've been, and the badges you picked up on the way."
        tone="sky"
        art={
          <>
            <Art name="compass" sizes="200px" className="absolute right-4 bottom-10 h-[66%] w-auto rotate-6" />
            <FlightPath
              d="M10 150 C90 60 190 40 290 96"
              box={[320, 200]}
              plane={64}
              className="absolute top-6 left-0 w-[64%]"
              colour="#014046"
            />
          </>
        }
      />
      <TravelsView />
    </>
  );
}
