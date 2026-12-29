import Link from "next/link";
import { Edge } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { DemoTag } from "@/components/ui/feedback";

const POINTS: [string, string][] = [
  [
    "Businesses show their paperwork",
    "Registration, address, owner identity and safety documents are checked one by one. You see which passed and which didn't.",
  ],
  [
    "Prices say what they include",
    "Estimates are labelled as estimates. Taxes, travel and extras are listed, not discovered at the counter.",
  ],
  [
    "Reviews come from real visits",
    "Only someone who completed a booking can write one. Until that's possible, you'll see no reviews rather than invented ones.",
  ],
  [
    "Agencies are verified separately",
    "Travel agencies go through their own checks before they can send you a quotation.",
  ],
  [
    "Something felt off? Tell us",
    "Report a place, a person or a listing from the safety centre, with or without your name.",
  ],
  ["Your details stay yours", "Nothing reaches a hotel or agency until you say so, for that one enquiry."],
];

export function TrustSection() {
  return (
    <section aria-labelledby="trust-title" className="relative bg-paper pt-12 pb-24 lg:pt-20 lg:pb-36">
      <Edge colour="white" flip />
      <div className="wrap grid gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
        <div>
          <h2 id="trust-title" className="h-lg text-teal">
            Explore with confidence.
          </h2>
          <p className="mt-4 text-lg">
            No trip is free of risk, and we won&rsquo;t pretend otherwise. What we can do is show you what has been
            checked, what hasn&rsquo;t, and who to call.
          </p>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/safety" className="link font-bold text-teal">
              Visit the safety centre
            </Link>
            <Link href="/settings/privacy" className="link font-bold text-teal">
              Control your data
            </Link>
          </p>
          <DemoTag className="mt-8 max-w-sm items-start">
            In this build, every &ldquo;verified&rdquo; mark comes from sample records and is labelled as a demo.
          </DemoTag>
        </div>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {POINTS.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <Doodle
                name="tick"
                boil={false}
                delay={0.1 + i * 0.12}
                dur={0.4}
                className="mt-1 h-6 w-7 shrink-0 text-ocean-deep"
              />
              <div>
                <h3 className="h-sm text-teal">{t}</h3>
                <p className="mt-1 text-ink-soft">{d}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
