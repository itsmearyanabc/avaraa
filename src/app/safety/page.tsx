import type { Metadata } from "next";
import { CircleCheck, Phone } from "lucide-react";
import { Art } from "@/components/brand/art";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { ReportForm } from "@/components/support/report-form";
import { DemoTag } from "@/components/ui/feedback";
import { checked, habits, helplines } from "@/data/safety";

export const metadata: Metadata = {
  title: "Safety centre",
  description: "Who to call in India, what Avara checks before listing a place, and how to report a problem.",
};

export default function SafetyPage() {
  const [first, ...rest] = helplines;
  return (
    <>
      <PageHead
        title="Go far. Get home."
        lead="Who to call, what we check, and how to tell us when something isn't right."
        tone="sand"
        art={<Art name="backpack" sizes="260px" className="absolute right-6 bottom-8 h-[74%] w-auto" />}
      />
      <Sheet>
        <div className="wrap pt-10 pb-20 lg:pt-14 lg:pb-28">
          <section aria-labelledby="call">
            <h2 id="call" className="h-lg text-teal">
              If you need help now
            </h2>
            <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
              <a
                href={`tel:${first.tel}`}
                className="on-dark grain group flex items-center gap-6 bg-teal px-6 py-7 text-ivory shadow-[0_16px_26px_-16px_rgb(6_38_40/.8)] sm:px-8"
                style={{ borderRadius: "10px 16px 11px 18px" }}
              >
                <Phone size={38} strokeWidth={2} aria-hidden className="shrink-0 text-lime" />
                <span>
                  <span className="num display block text-[clamp(3.6rem,7vw,5.5rem)] text-lime">{first.number}</span>
                  <strong className="mt-1 block text-lg">{first.name}</strong>
                  {first.note}
                </span>
              </a>
              <ul className="divide-y divide-dashed divide-[#c9b988]">
                {rest.map((h) => (
                  <li key={h.number}>
                    <a href={`tel:${h.tel}`} className="group flex items-center gap-5 py-4">
                      <span className="num w-24 shrink-0 text-3xl font-bold text-teal group-hover:underline group-hover:decoration-ocean group-hover:decoration-[3px] group-hover:underline-offset-4">
                        {h.number}
                      </span>
                      <span>
                        <strong className="block">{h.name}</strong>
                        <span className="text-ink-soft">{h.note}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section aria-labelledby="habits" className="mt-20">
            <h2 id="habits" className="h-lg text-teal">
              Small habits that help
            </h2>
            <div className="mt-8 grid gap-x-12 gap-y-12 md:grid-cols-3">
              {habits.map((h) => (
                <div key={h.title}>
                  <Art name={h.art} sizes="110px" className="h-20 w-auto" />
                  <h3 className="h-md mt-4 text-teal">{h.title}</h3>
                  <ul className="mt-2.5 list-disc space-y-2 pl-5 marker:text-sunset">
                    {h.list.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </Sheet>
      <Sheet colour="sand">
        <div className="wrap grid items-start gap-x-16 gap-y-14 pt-10 pb-24 lg:grid-cols-2 lg:pt-14 lg:pb-32">
          <section aria-labelledby="checks">
            <h2 id="checks" className="h-lg text-teal">
              What &ldquo;verified&rdquo; will mean
            </h2>
            <p className="mt-3 text-lg">
              Four checks, done before a stay, organiser or agency can carry the badge. Each listing shows which ones it
              has passed.
            </p>
            <ul className="mt-5 space-y-2.5">
              {checked.map((c) => (
                <li key={c} className="flex items-center gap-3 font-semibold">
                  <CircleCheck size={22} strokeWidth={2.4} aria-hidden className="shrink-0 text-ocean-deep" />
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-6">
              It means we looked, on a certain day. It doesn&rsquo;t mean nothing can go wrong. Weather turns, roads
              close and people have bad days, so keep your own judgement switched on.
            </p>
            <DemoTag className="mt-5">
              No real business has been checked for this demo. Badges marked (demo) are placeholders.
            </DemoTag>
          </section>
          <section id="report" aria-labelledby="report-t" className="scroll-mt-28">
            <h2 id="report-t" className="h-lg text-teal">
              Tell us what happened
            </h2>
            <p className="mt-3 mb-6 text-lg">For anything urgent, call 112 first.</p>
            <ReportForm />
          </section>
        </div>
      </Sheet>
    </>
  );
}
