import type { Metadata } from "next";
import { SharedTrip } from "@/components/trips/shared-trip";

export const metadata: Metadata = {
  title: "A trip somebody shared",
  robots: { index: false },
  referrer: "no-referrer",
};
export default function SharedTripPage() {
  return <SharedTrip />;
}
