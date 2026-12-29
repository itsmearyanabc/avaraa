import type { Metadata } from "next";
import { Checkout } from "@/components/bookings/checkout";
import { UrlState } from "@/hooks/use-url-state";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <UrlState>
      <Checkout />
    </UrlState>
  );
}
