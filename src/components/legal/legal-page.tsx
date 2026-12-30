import type { ReactNode } from "react";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { DemoTag } from "@/components/ui/feedback";
import { EDITED } from "@/data/legal";

export interface Clause {
  id: string;
  title: string;
  body: ReactNode;
}

/** Long-form pages. Quiet on purpose: a contents list and readable text. */
export function LegalPage({ title, lead, clauses }: { title: string; lead: string; clauses: Clause[] }) {
  return (
    <>
      <PageHead title={title} lead={lead} tone="sand" />
      <Sheet>
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 gap-y-10 pt-10 pb-24 lg:grid-cols-[15rem_minmax(0,42rem)] lg:pt-14 lg:pb-32">
          <nav aria-label="On this page" className="lg:sticky lg:top-28">
            <h2 className="font-bold text-teal">On this page</h2>
            <ol className="mt-2">
              {clauses.map((c) => (
                <li key={c.id}>
                  <a
                    href={`#${c.id}`}
                    className="inline-flex min-h-9 items-center text-ink-soft hover:text-teal hover:underline hover:decoration-ocean hover:decoration-2 hover:underline-offset-4"
                  >
                    {c.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div>
            <DemoTag>Draft for the demo, last edited {EDITED}. It needs a lawyer&rsquo;s review before launch.</DemoTag>
            {clauses.map((c) => (
              <section key={c.id} id={c.id} aria-labelledby={`${c.id}-t`} className="scroll-mt-28 pt-10">
                <h2 id={`${c.id}-t`} className="h-md text-teal">
                  {c.title}
                </h2>
                <div className="mt-3 space-y-3.5 text-[1.0625rem]/relaxed [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-sunset">
                  {c.body}
                </div>
              </section>
            ))}
          </div>
        </div>
      </Sheet>
    </>
  );
}
