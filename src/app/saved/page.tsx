import type { Metadata } from "next";
import { Art } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { Scrapbook } from "@/components/saved/scrapbook";
import { UrlState } from "@/hooks/use-url-state";

export const metadata: Metadata = { title: "Your scrapbook", robots: { index: false } };

export default function SavedPage() {
  return (
    <>
      <PageHead
        title="Your scrapbook"
        lead="Everything you&rsquo;ve bookmarked, taped in one place. Sort it into collections when it gets out of hand."
        tone="sun"
        art={
          <>
            <Art name="camera" sizes="220px" className="absolute right-0 bottom-12 h-[62%] w-auto -rotate-6" />
            <Doodle name="arrowLong" className="absolute top-14 left-0 h-14 w-[33%] text-sunset-deep" />
          </>
        }
      />
      <Sheet colour="ivory">
        <UrlState>
          <Scrapbook />
        </UrlState>
      </Sheet>
    </>
  );
}
