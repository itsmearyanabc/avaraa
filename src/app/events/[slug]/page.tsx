import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Edge, Tape } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { clock, priceLine, savedEvent } from "@/components/discovery/event-ticket";
import { SaveButton } from "@/components/discovery/save-button";
import { SketchMap } from "@/components/discovery/sketch-map";
import { AddToCalendar, EventDay, Tickets } from "@/components/events/event-date";
import { MoreEvents } from "@/components/events/more-events";
import { Night } from "@/components/events/night";
import { BackLink } from "@/components/ui/back-link";
import { Checks } from "@/components/ui/checks";
import { DemoTag, Verified } from "@/components/ui/feedback";
import { ShareButton } from "@/components/ui/share-button";
import { cityById } from "@/data/cities";
import { isSample } from "@/lib/format";
import { asset } from "@/lib/site";
import { api } from "@/services";

export const generateStaticParams = async () => (await api.events.list()).map(({ slug }) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const e = await api.events.get((await params).slug);
  if (!e) return {};
  return {
    title: `${e.title}, ${cityById(e.city).name}`,
    description: e.about,
    robots: { index: false },
    openGraph: { images: [asset(`/photographs/${e.photo}.jpg`)] },
  };
}

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params,
    e = await api.events.get(slug);
  if (!e) notFound();
  const city = cityById(e.city).name,
    around = await api.nearby.list({ city: e.city });
  return (
    <article>
      <Night moon={false} className="pb-24! lg:pb-36!">
        <div className="wrap">
          <BackLink light href="/events">
            All events
          </BackLink>
          <div className="mt-3 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
            <div className="relative mx-auto w-[82%] max-w-sm -rotate-2 drop-shadow-[0_18px_18px_rgb(0_0_0/.45)] lg:mx-0 lg:w-full">
              <Tape colour="lime" className="-top-4 left-1/2 -ml-13 rotate-2" />
              <div
                className="grain bg-[#ffefc4] p-3 pb-10"
                style={{
                  clipPath:
                    "polygon(1% 1%, 22% 0, 47% 1.2%, 71% 0, 99% 1.4%, 98.6% 24%, 100% 47%, 98.8% 71%, 99.6% 91%, 90% 94%, 82% 92.6%, 71% 97%, 60% 95%, 49% 99%, 37% 96.4%, 24% 99.4%, 12% 97%, 0 99%, 1% 66%, 0 31%)",
                }}
              >
                <div className="photo-img aspect-[4/5]">
                  <Photo id={e.photo} sizes="(min-width:1024px) 380px, 80vw" preload />
                </div>
              </div>
            </div>
            <div>
              <p className="text-lg font-bold text-sun">{e.category}</p>
              <h1 className="display mt-1 text-[clamp(3rem,7.4vw,6.6rem)] text-lime">{e.title}</h1>
              <p className="mt-4 max-w-xl text-xl">{e.about}</p>
              <dl className="mt-7 grid max-w-xl grid-cols-2 gap-x-8 gap-y-4 border-t-2 border-dashed border-ivory/30 pt-5">
                <div>
                  <dt className="text-ivory/80">When</dt>
                  <dd className="text-lg font-bold">
                    <EventDay event={e} />
                  </dd>
                </div>
                <div>
                  <dt className="text-ivory/80">Doors</dt>
                  <dd className="num text-lg font-bold">
                    {clock(e.start)} to {clock(e.end)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ivory/80">Where</dt>
                  <dd className="text-lg font-bold">
                    {e.venue}, {e.area}
                  </dd>
                </div>
                <div>
                  <dt className="text-ivory/80">Tickets</dt>
                  <dd className="num text-lg font-bold">
                    {priceLine(e).replace(/^from/, "From")}
                    {e.ageLimit && <span className="block text-base font-medium">Ages {e.ageLimit}</span>}
                  </dd>
                </div>
              </dl>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#tickets" className="btn">
                  See tickets
                </a>
                <AddToCalendar event={e} city={city} />
                <ShareButton title={`${e.title} on Avara`} className="min-h-12" />
                <SaveButton item={savedEvent(e)} className="size-12!" />
              </div>
            </div>
          </div>
        </div>
      </Night>

      <section className="grain relative bg-ivory pt-8 pb-20 lg:pt-12 lg:pb-28">
        <Edge colour="ivory" />
        <div className="wrap grid items-start gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-12">
            <section id="tickets" aria-labelledby="tickets-title" className="scroll-mt-28">
              <h2 id="tickets-title" className="h-lg text-teal">
                Tickets
              </h2>
              {isSample(e) && (
                <DemoTag className="mt-2">
                  Sample event. These tickets aren&rsquo;t real and nothing will be charged.
                </DemoTag>
              )}
              <div className="mt-3">
                <Tickets event={e} />
              </div>
            </section>
            <section aria-labelledby="by">
              <h2 id="by" className="h-lg text-teal">
                Who&rsquo;s behind it
              </h2>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 text-lg">
                <strong>{e.organiser.name}</strong>
                <Verified record={e.organiser.verification} className="text-base!" />
              </p>
              <div className="mt-2">
                <Checks record={e.organiser.verification} />
              </div>
            </section>
          </div>
          <section aria-labelledby="venue">
            <h2 id="venue" className="h-lg text-teal">
              {e.venue}
            </h2>
            <p className="mt-1.5 text-lg">
              {e.area}, {city}
            </p>
            <div className="sheet relative mt-6 p-2.5">
              <Tape colour="sunset" className="-top-4 right-8 rotate-6" />
              <SketchMap
                place={e.city}
                frame={[...around.map((n) => n.coords), e.coords]}
                bottom={56}
                route={false}
                pins={[{ id: e.slug, label: e.area, coords: e.coords }]}
                title={`Sketch map of ${city} with ${e.area} marked`}
              />
            </div>
            <p className="mt-2.5 text-sm text-ink-soft">The pin marks the neighbourhood. The venue is made up.</p>
            <h3 className="h-sm mt-8 text-teal">Before you go</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-sunset">
              {e.ageLimit && <li>Entry is {e.ageLimit}. Carry photo ID.</li>}
              {e.end < "06:00" ? (
                <li>It ends after midnight. Sort your ride home before you leave.</li>
              ) : (
                <li>Doors open around the start time. Early is less queue.</li>
              )}
              <li>Check the organiser&rsquo;s own page for refunds before you pay for anything.</li>
            </ul>
          </section>
        </div>
      </section>
      <MoreEvents event={e} />
    </article>
  );
}
