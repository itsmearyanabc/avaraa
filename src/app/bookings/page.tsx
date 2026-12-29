import type { Metadata } from "next";
import { BookingsView } from "@/components/bookings/bookings-view";
import { Art } from "@/components/brand/art";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { UrlState } from "@/hooks/use-url-state";

export const metadata: Metadata = { title: "Bookings", robots: { index: false } };

export default function BookingsPage() {
  return (
    <>
      <PageHead
        title="Bookings"
        lead="This demo can&rsquo;t take payments, so everything here is a practice run."
        tone="sky"
        art={<Art name="suitcase" sizes="260px" className="absolute right-6 bottom-8 h-[74%] w-auto -rotate-3" />}
      />
      <Sheet>
        <UrlState>
          <BookingsView />
        </UrlState>
      </Sheet>
    </>
  );
}
