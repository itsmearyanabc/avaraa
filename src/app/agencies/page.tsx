import type { Metadata } from "next";
import { AgenciesView } from "@/components/agencies/agencies-view";
import { Art } from "@/components/brand/art";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { UrlState } from "@/hooks/use-url-state";
import { api } from "@/services";

export const metadata: Metadata = {
  title: "Travel agencies",
  description: "Prefer it arranged? Ask a few agencies for quotations and compare them side by side.",
};

export default async function AgenciesPage() {
  const initial = await api.agencies.list();
  return (
    <>
      <PageHead
        title="Let someone else hold the clipboard"
        lead="Ask a few agencies at once, then compare what each one includes. You decide who gets your number."
        tone="ocean"
        className="[&_h1]:max-w-3xl [&_h1]:text-[clamp(2.4rem,5.2vw,4.25rem)]!"
        art={<Art name="road" sizes="380px" className="absolute right-0 bottom-8 w-[90%]" />}
      />
      <Sheet>
        <UrlState>
          <AgenciesView initial={initial} />
        </UrlState>
      </Sheet>
    </>
  );
}
