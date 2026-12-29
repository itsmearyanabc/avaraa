import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bus, CarFront, Plane, Ship, TrainFront } from "lucide-react";
import { Edge, Tape } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Photo } from "@/components/brand/print";
import { PassportStamp } from "@/components/brand/stamp";
import { CostSketch } from "@/components/destination/cost-sketch";
import { MonthStrip } from "@/components/destination/month-strip";
import { DestinationCard, savedDestination, stayLength } from "@/components/discovery/destination-card";
import { SaveButton } from "@/components/discovery/save-button";
import { SketchMap } from "@/components/discovery/sketch-map";
import { StayCard } from "@/components/discovery/stay-card";
import { Verified } from "@/components/ui/feedback";
import { ShareButton } from "@/components/ui/share-button";
import { cityById } from "@/data/cities";
import { moodById } from "@/data/moods";
import { hours, inr, listOf, money, shorten } from "@/lib/format";
import { km } from "@/lib/geo";
import { asset } from "@/lib/site";
import { api } from "@/services";
import type { Activity, Destination, Slot } from "@/types";

export const generateStaticParams = async () => (await api.destinations.list()).map(({ slug }) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const d = await api.destinations.get((await params).slug);
  if (!d) return {};
  return {
    title: `${d.name}: ${d.line.replace(/\.$/, "")}`,
    description: d.overview,
    openGraph: { images: [asset(`/photographs/${d.photos[0]}.jpg`)] },
  };
}

const MODE = { flight: Plane, train: TrainFront, bus: Bus, road: CarFront, ferry: Ship };
const SLOT: [Slot, string][] = [
  ["morning", "Mornings"],
  ["afternoon", "Afternoons"],
  ["evening", "Evenings"],
  ["night", "After dark"],
];
const similar = (d: Destination, all: Destination[]) =>
  all
    .filter((x) => x.slug !== d.slug)
    .map((x) => ({ x, n: x.moods.filter((m) => d.moods.includes(m)).length + (x.moods[0] === d.moods[0] ? 1.5 : 0) }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((v) => v.x);

/** Pins that are far enough apart to read: start with the first and keep adding whichever is furthest from the rest. */
function scattered(all: Activity[], n: number) {
  const out = [all[0]];
  while (out.length < Math.min(n, all.length))
    out.push(
      all
        .filter((a) => !out.includes(a))
        .map((a) => ({ a, d: Math.min(...out.map((o) => km(o.coords, a.coords))) }))
        .sort((p, q) => q.d - p.d)[0].a,
    );
  return out;
}

const Thing = ({ a, d }: { a: Activity; d: Destination }) => (
  <li className="flex items-start gap-3 py-3">
    <div className="min-w-0 flex-1">
      <p className="font-bold">{a.title}</p>
      <p className="hand text-lg/snug text-ink-soft">{a.note}</p>
    </div>
    <p className="num shrink-0 pt-0.5 text-right text-[0.9375rem]">
      <span className="block font-semibold">{inr(a.cost)}</span>
      <span className="text-ink-soft">{hours(a.hours)}</span>
    </p>
    <SaveButton
      bare
      item={{
        key: `experience:${a.id}`,
        kind: "experience",
        ref: a.id,
        title: a.title,
        sub: d.name,
        photo: d.photos[0],
        href: `/destinations/${d.slug}#things`,
      }}
    />
  </li>
);

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params,
    d = await api.destinations.get(slug);
  if (!d) notFound();
  const stays = await api.stays.list({ destination: slug }),
    picks = scattered(d.activities, 5),
    helpers = (await api.agencies.list(slug)).slice(0, 3),
    alike = similar(d, await api.destinations.list()),
    plan = `/plan?${new URLSearchParams({ q: `${d.days[0]} days in ${d.name}`, to: d.slug, days: String(d.days[0]) })}`;
  return (
    <article>
      {/* Photograph first, words second */}
      <header className="on-dark relative isolate min-h-[34rem] bg-teal-deep text-ivory lg:min-h-[min(46rem,calc(100svh-4.75rem))]">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <Photo id={d.photos[0]} sizes="100vw" preload />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(1_30_34/.88),rgb(1_30_34/.34)_46%,transparent_70%)]" />
        </div>
        <div className="wrap flex min-h-[inherit] flex-col justify-end pt-40 pb-20 lg:pb-28">
          <p className="text-lg font-semibold">{d.state === d.name ? "India" : `${d.state}, India`}</p>
          <h1 className="display text-[clamp(3.4rem,11vw,9rem)] text-ivory">{d.name}</h1>
          <p className="hand mt-1 max-w-xl text-2xl/snug sm:text-3xl/snug">{d.line}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={plan} className="btn">
              Plan {d.days[0]} days here
            </Link>
            <ShareButton title={`${d.name} on Avara`} className="min-h-12" />
            <SaveButton item={savedDestination(d)} className="size-12!" />
          </div>
        </div>
      </header>

      <section className="grain relative bg-ivory pt-4 pb-20 lg:pb-28">
        <Edge colour="ivory" />
        <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div className="pt-6 lg:pt-10">
            <p className="text-xl/relaxed text-pretty lg:text-2xl/relaxed">{d.overview}</p>
            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-t-2 border-dashed border-line pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-ink-soft">Stay for</dt>
                <dd className="text-lg font-bold">{stayLength(d)}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Per day, each</dt>
                <dd className="num text-lg font-bold">
                  {money(d.perDay.budget)} to {money(d.perDay.comfort)}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-ink-soft">Good for</dt>
                <dd className="text-lg font-bold">{listOf(d.moods.slice(0, 3).map((m) => moodById(m).noun))}</dd>
              </div>
            </dl>
            <h2 className="h-md mt-10 text-teal">When to go</h2>
            <p className="mt-2 mb-5 max-w-2xl">{d.bestTime}</p>
            <MonthStrip best={d.bestMonths} />
          </div>
          <div className="relative z-20 mx-auto h-[25rem] w-full max-w-sm lg:-mt-20 lg:h-[33rem]">
            <figure className="photo absolute top-0 right-0 w-[78%] rotate-3 pb-[0.6rem]">
              <Tape colour="lime" className="-top-4 left-1/3 -rotate-6" />
              <div className="photo-img aspect-[4/5]">
                <Photo id={d.photos[1]} sizes="320px" />
              </div>
            </figure>
            <figure className="photo absolute bottom-0 left-0 w-[62%] -rotate-5">
              <div className="photo-img aspect-square">
                <Photo id={d.photos[2]} sizes="260px" />
              </div>
              <figcaption className="hand px-1 py-2 text-lg/snug text-teal">{d.note}</figcaption>
            </figure>
            <PassportStamp
              top={d.name.length > 12 ? d.name.split(" ")[0].toUpperCase() : d.name.toUpperCase()}
              bottom="WAS HERE"
              sub="AVARA"
              className="absolute right-0 bottom-2 w-28 lg:w-32"
              colour="#b93a14"
              tilt={12}
            />
          </div>
        </div>
      </section>

      <section
        id="things"
        aria-labelledby="things-title"
        className="grain relative bg-sand pt-10 pb-20 lg:pt-14 lg:pb-28"
      >
        <Edge colour="sand" />
        <div className="wrap">
          <h2 id="things-title" className="h-lg text-teal">
            What we&rsquo;d do
          </h2>
          <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="sheet relative p-2.5">
                <Tape colour="sunset" className="-top-4 left-8 -rotate-6" />
                <SketchMap
                  place={d.slug}
                  frame={d.activities.map((a) => a.coords)}
                  pins={picks.map((a) => ({ id: a.id, label: shorten(a.title, 24), coords: a.coords }))}
                  route={false}
                  bottom={50}
                  title={`Sketch map of ${d.name} with ${picks.map((p) => p.title).join(", ")}`}
                />
              </div>
              <p className="mt-2.5 text-sm text-ink-soft">Sketch map, not to scale. Costs are rough and per person.</p>
            </div>
            <div className="space-y-7">
              {SLOT.map(([s, label]) => {
                const list = d.activities.filter((a) => a.slot === s);
                return list.length ? (
                  <div key={s}>
                    <h3 className="h-md text-teal">{label}</h3>
                    <ul className="mt-1 divide-y divide-dashed divide-[#c9b988]">
                      {list.map((a) => (
                        <Thing key={a.id} a={a} d={d} />
                      ))}
                    </ul>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="eat-title" className="grain relative bg-ivory pt-10 pb-20 lg:pt-14 lg:pb-28">
        <Edge colour="ivory" flip />
        <div className="wrap">
          <div className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
            <div>
              <h2 id="eat-title" className="h-lg text-teal">
                Eat this
              </h2>
              <ul className="mt-5 divide-y divide-dashed divide-[#c9b988]">
                {d.food.map((f, i) => (
                  <li key={f.dish} className="flex items-center gap-4 py-3.5">
                    <Doodle
                      name={(["star", "heart", "sparkle"] as const)[i % 3]}
                      className="size-7 shrink-0 text-sunset"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-bold">{f.dish}</p>
                      <p className="text-ink-soft">{f.where}</p>
                    </div>
                    <p className="num font-semibold">{inr(f.cost)}</p>
                    <SaveButton
                      bare
                      item={{
                        key: `food:${d.slug}-${i}`,
                        kind: "food",
                        ref: `${d.slug}-${i}`,
                        title: f.dish,
                        sub: `${f.where}, ${d.name}`,
                        photo: d.photos[1],
                        href: `/destinations/${d.slug}#eat-title`,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="h-lg text-teal">Getting there</h2>
              <ul className="mt-5 divide-y divide-dashed divide-[#c9b988]">
                {d.transport.map((t) => {
                  const I = MODE[t.mode];
                  return (
                    <li key={t.mode} className="flex gap-4 py-3.5">
                      <I size={24} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0 text-ocean-deep" />
                      <p>
                        <strong className="block first-letter:uppercase">{t.mode}</strong>
                        {t.detail}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <h2 className="h-lg mt-16 text-teal">Where to sleep</h2>
          <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-2">
            {stays.length ? (
              <ul className="grid gap-8">
                {stays.map((s) => (
                  <li key={s.slug} className="flex">
                    <StayCard stay={s} className="w-full" sizes="(min-width:1024px) 580px, 92vw" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="max-w-xl text-lg">
                No stays listed here yet.{" "}
                <Link href="/stays" className="link font-bold text-teal">
                  See stays elsewhere
                </Link>
                , or ask an agency for help.
              </p>
            )}
            {helpers.length > 0 && (
              <div>
                <h3 className="h-md text-teal">Rather have it arranged?</h3>
                <p className="mt-2">These agencies know {d.name}. Ask for a quotation and compare before you decide.</p>
                <ul className="mt-4 divide-y divide-dashed divide-[#c9b988] border-y border-dashed border-[#c9b988]">
                  {helpers.map((a) => (
                    <li key={a.slug} className="group relative flex items-center gap-4 py-4">
                      <div className="photo-img size-20 shrink-0">
                        <Photo id={a.photo} alt="" sizes="80px" />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/agencies/${a.slug}?for=${d.slug}`}
                          className="text-lg font-bold after:absolute after:inset-0 group-hover:underline"
                        >
                          {a.name}
                        </Link>
                        <p className="text-ink-soft">
                          {a.specialities[0]}, from {cityById(a.base).name}
                        </p>
                        <Verified record={a.verification} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="cost-title" className="grain relative bg-sky pt-10 pb-20 lg:pt-14 lg:pb-28">
        <Edge colour="sky" />
        <div className="wrap">
          <h2 id="cost-title" className="h-lg mb-7 text-teal">
            What it might cost
          </h2>
          <CostSketch slug={d.slug} name={d.name} days={d.days} />
        </div>
      </section>

      <section aria-labelledby="safe-title" className="relative bg-paper pt-10 pb-20 lg:pt-14 lg:pb-28">
        <Edge colour="white" />
        <div className="wrap">
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <h2 id="safe-title" className="h-lg text-teal">
              Before you go
            </h2>
            <div>
              <ul className="space-y-3 text-lg">
                {d.safety.map((s) => (
                  <li key={s} className="flex gap-3.5">
                    <span aria-hidden className="mt-2.5 h-2 w-3.5 shrink-0 -rotate-12 rounded-[2px] bg-sunset" />
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-ink-soft">
                Conditions change. Check local advisories before you travel. In an emergency anywhere in India, call{" "}
                <a href="tel:112" className="link font-bold text-teal">
                  112
                </a>
                .{" "}
                <Link href="/safety" className="link font-semibold text-teal">
                  More in the safety centre
                </Link>
              </p>
            </div>
          </div>
          <h2 className="h-lg mt-20 text-teal">If you like {d.name}</h2>
          <ul className="mt-7 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {alike.map((x, i) => (
              <li key={x.slug} className={i === 2 ? "sm:max-lg:hidden" : undefined}>
                <DestinationCard d={x} tilt={[-1.2, 1.4, -0.8][i]} tape={(["ocean", undefined, "sun"] as const)[i]} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
