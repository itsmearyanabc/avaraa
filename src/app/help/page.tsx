import type { Metadata } from "next";
import Link from "next/link";
import { Art, Edge } from "@/components/brand/art";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { HelpView } from "@/components/support/help-view";
import { PartnerForm } from "@/components/support/partner-form";

export const metadata: Metadata = {
  title: "Help and support",
  description: "Answers about planning, sharing, booking and your data, plus how to list your business on Avara.",
};

export default function HelpPage() {
  return (
    <>
      <PageHead
        title="Lost? Good start."
        lead="Answers for when you'd rather not be."
        tone="sky"
        art={<Art name="compass" sizes="260px" className="absolute right-6 bottom-10 h-[64%] w-auto rotate-6" />}
      />
      <Sheet>
        <HelpView />
      </Sheet>
      <section
        id="partners"
        aria-labelledby="partners-t"
        className="on-dark grain relative scroll-mt-16 bg-teal pt-10 pb-24 text-ivory lg:pt-14 lg:pb-32"
      >
        <Edge colour="teal" />
        <div className="wrap grid items-start gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="lg:pt-4">
            <h2 id="partners-t" className="h-lg text-lime">
              Run somewhere worth leaving home for?
            </h2>
            <p className="mt-4 max-w-md text-lg">
              Stays, guides, kitchens, venues, agencies. Tell us what you do. Before a listing goes live we check the
              business, the address, the owner and the safety paperwork.
            </p>
            <p className="mt-4 max-w-md text-ivory/85">
              Partners will get their own space to manage listings. This form is only the first hello. See{" "}
              <Link href="/safety" className="font-semibold text-lime underline decoration-2 underline-offset-4">
                what we check
              </Link>
              .
            </p>
          </div>
          <PartnerForm />
        </div>
      </section>
    </>
  );
}
