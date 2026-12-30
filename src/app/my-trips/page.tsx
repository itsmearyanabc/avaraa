import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { FlightPath } from "@/components/brand/flight";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { MyTrips } from "@/components/trips/my-trips";
import { UrlState } from "@/hooks/use-url-state";
import { HAS_ACCOUNTS } from "@/lib/accounts";

export const metadata: Metadata = { title: "My trips", robots: { index: false } };

export default function MyTripsPage() {
  return (
    <>
      <PageHead
        title="My trips"
        lead={`Plans that actually leave the group chat.${HAS_ACCOUNTS ? "" : " They live in this browser, no account needed."}`}
        tone="ocean"
        art={
          <>
            <Art name="backpack" sizes="200px" className="absolute right-4 bottom-10 h-[70%] w-auto rotate-3" />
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
      <Sheet>
        <UrlState>
          <MyTrips />
        </UrlState>
      </Sheet>
    </>
  );
}
