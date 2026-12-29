import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { ExploreView } from "@/components/explore/explore-view";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { UrlState } from "@/hooks/use-url-state";
import { api } from "@/services";

export const metadata: Metadata = {
  title: "Explore places",
  description: "Beaches, mountains, old towns and forests across India. Filter by mood, budget and how long you have.",
};

export default async function ExplorePage() {
  const initial = await api.destinations.list();
  return (
    <>
      <PageHead
        title="Where to?"
        lead="Pick a mood, a budget, or just start typing."
        tone="sky"
        art={
          <>
            <Art name="sun" sizes="220px" className="absolute top-4 right-0 w-[46%]" />
            <Art name="cloud-1" sizes="280px" className="absolute top-24 right-[25%] w-[57%]" />
            <Art name="cloud-2" sizes="160px" className="absolute top-8 left-0 w-[31%]" />
          </>
        }
      />
      <Sheet>
        <UrlState>
          <ExploreView initial={initial} />
        </UrlState>
      </Sheet>
    </>
  );
}
