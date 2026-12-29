import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { Cutout } from "@/components/brand/cutout";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { StaysView } from "@/components/stays/stays-view";
import { UrlState } from "@/hooks/use-url-state";
import { api } from "@/services";

export const metadata: Metadata = {
  title: "Stays",
  description: "Beach huts, attic rooms, estate bungalows and bunks. Filter by place, price and what's been checked.",
};

export default async function StaysPage() {
  const initial = await api.stays.list();
  return (
    <>
      <PageHead
        title="Somewhere to sleep"
        lead="Huts, havelis, bunks and one very good hammock."
        tone="sunset"
        art={
          <>
            <Art name="sun" sizes="180px" className="absolute top-7 right-[4%] w-[32%]" />
            <Cutout name="huts" sizes="600px" className="absolute -right-[7%] bottom-6 w-[101%] max-w-none" />
          </>
        }
      />
      <Sheet>
        <UrlState>
          <StaysView initial={initial} />
        </UrlState>
      </Sheet>
    </>
  );
}
