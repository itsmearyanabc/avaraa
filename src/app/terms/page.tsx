import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type Clause } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "What you can expect from this demonstration of Avara, and what it can't do yet.",
};

const clauses: Clause[] = [
  {
    id: "demo",
    title: "This is a demonstration",
    body: (
      <>
        <p>
          The stays, events, agencies, quotations and prices here are invented. Destinations are real, but costs,
          distances and travel times are estimates. Nothing on this site can be bought, booked or reserved.
        </p>
      </>
    ),
  },
  {
    id: "plans",
    title: "Plans are suggestions",
    body: (
      <>
        <p>
          Avara suggests places and rough costs from sample data. Check opening times, permits, weather, road conditions
          and fares yourself before you spend money or set off.
        </p>
      </>
    ),
  },
  {
    id: "safety",
    title: "Looking after yourself",
    body: (
      <>
        <p>
          Travel has risks we can&rsquo;t remove. Follow local rules, listen to guides and lifeguards, and don&rsquo;t
          rely on this site in an emergency. The{" "}
          <Link href="/safety" className="link font-semibold">
            safety centre
          </Link>{" "}
          lists the numbers to call.
        </p>
      </>
    ),
  },
  {
    id: "practice",
    title: "Practice bookings",
    body: (
      <>
        <p>
          You can walk through checkout to see how it works. No payment is taken, no card details are asked for, and no
          booking is made. Cancellation rules shown on a stay are examples.
        </p>
      </>
    ),
  },
  {
    id: "fair",
    title: "Fair use",
    body: (
      <>
        <p>
          Please don&rsquo;t use the site to mislead anyone, for example by presenting a sample listing or a practice
          booking as real.
        </p>
      </>
    ),
  },
  {
    id: "photos",
    title: "Photographs and artwork",
    body: (
      <>
        <p>
          The photographs belong to the people who took them and are used under open licences. Each one is listed on the{" "}
          <Link href="/credits" className="link font-semibold">
            credits page
          </Link>
          . The Avara name, logo and illustrations belong to Avara.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <>
        <p>
          These terms will be replaced before Avara takes its first real booking, and we&rsquo;ll say so clearly when
          they are.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms and conditions" lead="What to expect from this version of Avara." clauses={clauses} />;
}
