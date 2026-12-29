import type { Metadata } from "next";
import { TripFromAddress, TripView } from "@/components/trips/trip-view";
import { UrlState } from "@/hooks/use-url-state";
import { IS_STATIC } from "@/lib/site";

export const metadata: Metadata = { title: "Your trip", robots: { index: false } };

/** Trips are kept in the visitor's browser, so a server accepts any id. A static host can't, so one page there reads the id from the address. */
export const generateStaticParams = IS_STATIC ? () => [{ id: "view" }] : undefined;

export default async function TripPage({ params }: PageProps<"/trips/[id]">) {
  const { id } = await params;
  return IS_STATIC ? (
    <UrlState>
      <TripFromAddress />
    </UrlState>
  ) : (
    <TripView id={id} />
  );
}
