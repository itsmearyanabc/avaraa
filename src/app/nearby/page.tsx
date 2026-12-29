import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { Cutout } from "@/components/brand/cutout";
import { Print } from "@/components/brand/print";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { NearbyView } from "@/components/nearby/nearby-view";
import { DEFAULT_CITY } from "@/data/cities";
import { UrlState } from "@/hooks/use-url-state";
import { SPENDS, TIMES } from "@/lib/nearby-plan";
import { api } from "@/services";

export const metadata: Metadata = {
  title: "Experiences nearby",
  description: "Two hours, half a day or a full one. Small plans for the city you're already in.",
};

export default async function NearbyPage() {
  const initial = await api.nearby.list({ city: DEFAULT_CITY, maxCost: SPENDS[1].max, maxHours: TIMES[1].hours });
  return (
    <>
      <PageHead
        title="Go somewhere. Even if it&rsquo;s nearby."
        lead="Leave the leave application for later. Tell us how long you have and we&rsquo;ll string something together."
        tone="sand"
        className="[&_h1]:max-w-3xl [&_h1]:text-[clamp(2.4rem,5.2vw,4.25rem)]!"
        art={
          <>
            <Print
              id="chai"
              tilt={-6}
              tape="lime"
              ratio="1/1"
              sizes="200px"
              caption="Step one"
              className="absolute! top-[17%] left-[5%] w-[39%]"
            />
            <Art name="compass" sizes="200px" className="absolute top-[13%] right-[7%] w-[41%] rotate-6" />
            <Cutout name="puri" sizes="200px" className="absolute -right-[2%] -bottom-1 w-[33%] rotate-12" />
          </>
        }
      />
      <Sheet>
        <UrlState>
          <NearbyView initial={initial} />
        </UrlState>
      </Sheet>
    </>
  );
}
