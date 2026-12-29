import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskButton, Packages } from "@/components/agencies/packages";
import { Edge } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { BackLink } from "@/components/ui/back-link";
import { Checks } from "@/components/ui/checks";
import { DemoTag, Verified } from "@/components/ui/feedback";
import { Reviews } from "@/components/ui/reviews";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { isSample } from "@/lib/format";
import { api } from "@/services";

export const generateStaticParams = async () => (await api.agencies.list()).map(({ slug }) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: PageProps<"/agencies/[slug]">): Promise<Metadata> {
  const a = await api.agencies.get((await params).slug);
  return a ? { title: a.name, description: a.about, robots: { index: false } } : {};
}

export default async function AgencyPage({ params }: PageProps<"/agencies/[slug]">) {
  const { slug } = await params,
    a = await api.agencies.get(slug);
  if (!a) notFound();
  return (
    <article>
      <header className="relative bg-teal-deep">
        <div className="absolute inset-0 overflow-hidden">
          <Photo id={a.photo} sizes="100vw" preload />
        </div>
        <div className="wrap flex min-h-[24rem] items-end pt-28 lg:min-h-[31rem]">
          <div className="sheet grain relative z-20 -mb-12 w-full max-w-3xl px-6 pt-5 pb-7 sm:px-10 sm:pt-7 sm:pb-9">
            <BackLink href="/agencies">All agencies</BackLink>
            <h1 className="h-xl mt-1 text-teal">{a.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
              <span>
                {cityById(a.base).name}, since {a.since}
              </span>
              <Verified record={a.verification} className="text-base!" />
            </p>
          </div>
        </div>
      </header>
      <section className="grain relative bg-ivory pt-24 pb-20 lg:pt-28 lg:pb-28">
        <Edge colour="ivory" />
        <div className="wrap grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div>
            <p className="text-xl/relaxed text-pretty lg:text-2xl/relaxed">{a.about}</p>
            {isSample(a) && (
              <DemoTag className="mt-3">Sample agency. The business, packages and prices are invented.</DemoTag>
            )}
            <h2 className="h-lg mt-12 text-teal">Trips they run</h2>
            <Packages agency={a} />
            <h2 className="h-lg mt-14 mb-4 text-teal">Reviews</h2>
            <Reviews list={a.reviews} what="this agency" />
          </div>
          <aside aria-label="About this agency" className="space-y-8 lg:sticky lg:top-28">
            <div className="sheet grain relative px-5 pt-5 pb-6">
              <h2 className="h-md text-teal">Something else in mind?</h2>
              <p className="mt-1.5 mb-5">Tell them where, when and how many. They only see what you tick.</p>
              <AskButton agency={a}>Ask for a quotation</AskButton>
            </div>
            <div>
              <h2 className="h-sm text-teal">Good at</h2>
              <p className="mt-1">{a.specialities.join(", ")}</p>
            </div>
            <div>
              <h2 className="h-sm text-teal">Goes to</h2>
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                {a.serves.map((s) => (
                  <li key={s}>
                    <Link href={`/destinations/${s}`} className="link inline-flex min-h-8 items-center">
                      {destinationBySlug(s)!.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="h-sm text-teal">What&rsquo;s been checked</h2>
              <Checks record={a.verification} />
            </div>
          </aside>
        </div>
      </section>
    </article>
  );
}
