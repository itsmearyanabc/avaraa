import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { Edge, Tape } from "@/components/brand/art";
import { SaveButton } from "@/components/discovery/save-button";
import { SketchMap } from "@/components/discovery/sketch-map";
import { savedStay, StayCard } from "@/components/discovery/stay-card";
import { BookingCard } from "@/components/stays/booking-card";
import { BackLink } from "@/components/ui/back-link";
import { Checks } from "@/components/ui/checks";
import { DemoTag, Verified } from "@/components/ui/feedback";
import { PhotoWall } from "@/components/ui/photo-wall";
import { Reviews } from "@/components/ui/reviews";
import { ShareButton } from "@/components/ui/share-button";
import { destinationBySlug } from "@/data/destinations";
import { isSample, money } from "@/lib/format";
import { km } from "@/lib/geo";
import { asset } from "@/lib/site";
import { api } from "@/services";

export const generateStaticParams = async () => (await api.stays.list()).map(({ slug }) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: PageProps<"/stays/[slug]">): Promise<Metadata> {
  const s = await api.stays.get((await params).slug);
  if (!s) return {};
  return {
    title: s.name,
    description: s.about,
    robots: { index: false },
    openGraph: { images: [asset(`/photographs/${s.photos[0]}.jpg`)] },
  };
}

export default async function StayPage({ params }: PageProps<"/stays/[slug]">) {
  const { slug } = await params,
    s = await api.stays.get(slug);
  if (!s) notFound();
  const d = destinationBySlug(s.destination)!,
    near = [...d.activities]
      .map((a) => ({ a, far: km(s.coords, a.coords) }))
      .sort((x, y) => x.far - y.far)
      .slice(0, 3);
  const others = (await api.stays.list())
    .filter((x) => x.slug !== slug)
    .map((x) => ({
      x,
      n: (x.destination === s.destination ? 3 : 0) + (x.kind === s.kind ? 1.5 : 0) + (x.tier === s.tier ? 1 : 0),
    }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((v) => v.x);
  return (
    <article>
      <div className="grain relative bg-ivory pt-12 pb-20 lg:pt-14 lg:pb-28">
        <div className="wrap">
          <BackLink href="/stays">All stays</BackLink>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <h1 className="h-xl text-teal">{s.name}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
                <span>
                  {s.kind} in{" "}
                  <Link href={`/destinations/${d.slug}`} className="link">
                    {d.name}
                  </Link>
                  . {s.area}
                </span>
                <Verified record={s.verification} className="text-base!" />
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ShareButton title={`${s.name} on Avara`} className="min-h-12" />
              <SaveButton item={savedStay(s)} className="size-12!" />
            </div>
          </div>
          <PhotoWall
            ids={s.photos}
            name={s.name}
            href={`/stays/${s.slug}`}
            className="mt-7 grid gap-2.5 sm:h-[30rem] sm:grid-cols-[2fr_1fr] sm:grid-rows-2"
            cells={["aspect-[4/3] sm:row-span-2 sm:aspect-auto", "hidden sm:block", "hidden sm:block"]}
            sizes={["(min-width:640px) 66vw, 92vw", "32vw", "32vw"]}
          />
          {isSample(s) && (
            <DemoTag className="mt-3">
              Sample listing. This stay is made up, and the photographs show the area rather than the rooms.
            </DemoTag>
          )}

          <div className="mt-10 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_23rem]">
            <p className="text-xl/relaxed text-pretty lg:col-start-1 lg:text-2xl/relaxed">{s.about}</p>
            <aside
              aria-label="Dates and price"
              className="lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1"
            >
              <BookingCard stay={s} />
              <p className="mt-4 px-1 text-ink-soft">
                Going with more than a handful of people?{" "}
                <Link href={`/agencies?for=${d.slug}`} className="link">
                  Ask an agency
                </Link>
                .
              </p>
            </aside>
            <div className="space-y-12 lg:col-start-1">
              <section aria-labelledby="has">
                <h2 id="has" className="h-md text-teal">
                  What you get
                </h2>
                <ul className="mt-3 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                  {s.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-3">
                      <Check size={20} strokeWidth={3} aria-hidden className="shrink-0 text-ocean-deep" />
                      {a}
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="rooms">
                <h2 id="rooms" className="h-md text-teal">
                  Rooms
                </h2>
                <ul className="mt-2 divide-y divide-dashed divide-[#c9b988]">
                  {s.rooms.map((r) => (
                    <li key={r.name} className="flex items-baseline justify-between gap-4 py-3">
                      <p>
                        <strong className="text-lg">{r.name}</strong>
                        <span className="block text-ink-soft">Sleeps {r.sleeps}</span>
                      </p>
                      <p className="num">
                        <strong>{money(r.price)}</strong> <span className="text-ink-soft">a night</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="where">
                <h2 id="where" className="h-md text-teal">
                  Where it is
                </h2>
                <div className="sheet relative mt-6 p-2.5">
                  <Tape colour="sunset" className="-top-4 right-8 rotate-6" />
                  <SketchMap
                    place={d.slug}
                    frame={[...d.activities.map((a) => a.coords), s.coords]}
                    route={false}
                    bottom={56}
                    pins={[{ id: s.slug, label: s.name, coords: s.coords }]}
                    title={`Sketch map of ${d.name} with ${s.name} marked`}
                  />
                </div>
                <ul className="mt-4 divide-y divide-dashed divide-[#c9b988]">
                  {near.map(({ a, far }) => (
                    <li key={a.id} className="flex justify-between gap-4 py-2.5">
                      <span className="font-medium">{a.title}</span>
                      <span className="num shrink-0 text-ink-soft">
                        {far < 1 ? "A short walk" : `About ${Math.round(far)} km`}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="checked">
                <h2 id="checked" className="h-md text-teal">
                  What&rsquo;s been checked
                </h2>
                <div className="mt-2">
                  <Checks record={s.verification} />
                </div>
              </section>
              <section aria-labelledby="rules">
                <h2 id="rules" className="h-md text-teal">
                  House rules
                </h2>
                <dl className="mt-2 divide-y divide-dashed divide-[#c9b988]">
                  {s.policies.map((p) => (
                    <div key={p.label} className="flex justify-between gap-6 py-2.5">
                      <dt className="text-ink-soft">{p.label}</dt>
                      <dd className="text-right font-medium">{p.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section aria-labelledby="reviews">
                <h2 id="reviews" className="h-md mb-3 text-teal">
                  Reviews
                </h2>
                <Reviews list={s.reviews} what="this stay" />
              </section>
            </div>
          </div>
        </div>
      </div>
      <section aria-labelledby="more" className="relative bg-sand pt-10 pb-20 lg:pt-14 lg:pb-28">
        <Edge colour="sand" />
        <div className="wrap">
          <h2 id="more" className="h-lg text-teal">
            Or sleep here
          </h2>
          <ul className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <StayCard stay={o} className="h-full" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
