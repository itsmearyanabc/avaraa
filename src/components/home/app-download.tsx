import { Plane } from "lucide-react";
import { Art, Edge, Strip, Tape } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { FlightPath } from "@/components/brand/flight";
import { Photo } from "@/components/brand/print";
import { Reveal, Scene } from "@/components/brand/scene";
import { cx } from "@/lib/format";
import { APP_LINKS } from "@/lib/app-links";
import { HomeScreen } from "./home-screen";

const STORES = [
  { key: "android", name: "Google Play", phones: "Android phones" },
  { key: "ios", name: "App Store", phones: "iPhone" },
] as const;

const STOPS = [
  ["6:10", "Half Moon Beach, before the crowd"],
  ["9:00", "Breakfast by the car street"],
  ["17:45", "Sunset from the cliff path"],
];

/** A boarding pass for one store. It is only a link once the app is really there to download. */
function StoreTicket({ name, phones, href }: { name: string; phones: string; href: string }) {
  const body = (
    <>
      <span className="flex flex-1 flex-col justify-center py-3 pl-5">
        <span className="display text-[1.6rem] text-teal">{name}</span>
        <span className="mt-1 text-[0.9375rem] text-ink-soft">{phones}</span>
      </span>
      <span
        className={cx(
          "perf flex w-[32%] items-center justify-center text-line",
          href && "bg-lime transition-colors group-hover:bg-sun",
        )}
      >
        <span className={cx("text-teal", href ? "font-bold" : "hand text-xl")}>{href ? "Get it" : "Coming"}</span>
      </span>
    </>
  );
  const look = "ticket flex min-h-22 w-full bg-paper sm:w-72";
  return href ? (
    <a href={href} target="_blank" rel="noopener" className={cx(look, "group")}>
      {body}
      <span className="sr-only">: download Avara, opens the store in a new tab</span>
    </a>
  ) : (
    <div className={look}>{body}</div>
  );
}

/** The app, and an honest word about when. Named after the one thing an app can do that a website can't. */
export function AppDownload() {
  const live = Boolean(APP_LINKS.android || APP_LINKS.ios),
    everywhere = Boolean(APP_LINKS.android && APP_LINKS.ios);
  return (
    <section
      id="app"
      aria-labelledby="app-title"
      className="grain relative isolate overflow-x-clip bg-ocean pt-12 pb-44 lg:pt-20 lg:pb-56"
    >
      <Edge colour="ocean" />
      <Scene className="absolute inset-0 -z-10 overflow-clip">
        <Art
          name="cloud-2"
          sizes="260px"
          className="loop a-drift absolute top-[7%] right-[3%] hidden w-56 opacity-90 lg:block"
        />
        <Art
          name="cloud-1"
          sizes="200px"
          className="loop a-drift absolute top-[12%] left-[57%] hidden w-40 opacity-80 lg:block"
        />
        <Strip name="wave-2" tile={1200} dur={58} className="bottom-6 h-28 lg:h-36" />
        <Strip name="wave-1" tile={1200} dur={46} reverse className="bottom-0 h-20 lg:h-24" />
      </Scene>
      <FlightPath
        className="pointer-events-none absolute top-[30%] left-1/2 hidden w-[90rem] -translate-x-1/2 lg:block"
        box={[1440, 300]}
        d="M700 250 C800 190 850 60 960 70 C1040 78 1030 150 980 140 C900 124 1060 -10 1460 30"
        plane={64}
        dur={5}
        colour="#014046"
      />
      <div className="wrap relative grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          <h2 id="app-title" className="h-xl text-teal">
            <span className="block">Made for</span>
            <span className="relative inline-block">
              airplane mode.
              <Doodle name="underline" className="absolute top-full left-0 -mt-1 h-4 w-full text-paper" stretch />
            </span>
          </h2>
          <p className="mt-7 max-w-xl text-lg font-medium text-teal">
            {live
              ? "Your whole trip lives on your phone, so it still opens where the signal doesn’t."
              : "The app will keep your whole trip on your phone, so it opens where the signal doesn’t. It’s what we’re building next: Android first, then iPhone."}
          </p>
          <ul className="mt-7 flex flex-wrap gap-4" aria-label="Where to get the app">
            {STORES.map((s) => (
              <li key={s.key} className="w-full drop-shadow-[0_6px_8px_rgb(6_38_40/0.22)] sm:w-auto">
                <StoreTicket name={s.name} phones={s.phones} href={APP_LINKS[s.key]} />
              </li>
            ))}
          </ul>
          {!everywhere && <HomeScreen />}
        </div>
        <Reveal kind="drop" from={6} className="mx-auto w-full max-w-[19rem]">
          <figure className="relative rotate-3">
            <Tape colour="sunset" className="-top-4 left-1/2 -ml-13 -rotate-6" />
            <div aria-hidden className="rounded-[2.6rem] bg-teal p-2.5 shadow-[0_24px_36px_-20px_rgb(6_38_40/0.75)]">
              <div className="overflow-hidden rounded-[2.1rem] bg-paper">
                <p className="flex items-center justify-between px-6 pt-3 pb-2 text-sm font-bold text-teal">
                  <span className="num">5:52</span>
                  <span className="flex items-center gap-1.5">
                    <Plane className="size-4 fill-teal" /> No signal
                  </span>
                </p>
                <div className="relative h-36 bg-sand">
                  <Photo id="gokarna" alt="" sizes="300px" />
                </div>
                <div className="px-5 pt-4 pb-6">
                  <p className="display text-2xl text-teal">Gokarna, day 2</p>
                  <ol className="relative mt-3 grid gap-3 before:absolute before:inset-y-2 before:left-[3.7rem] before:border-l-3 before:border-dotted before:border-sunset">
                    {STOPS.map(([time, what]) => (
                      <li key={time} className="grid grid-cols-[3rem_1fr] gap-x-7 text-[0.9375rem]/snug">
                        <b className="num text-right text-teal">{time}</b>
                        <span>{what}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-4 flex items-center gap-2 rounded-md bg-sand px-3 py-2 text-sm font-bold text-teal">
                    <Doodle name="tick" boil={false} className="h-4 w-5 text-ocean-deep" />
                    Saved on this phone
                  </p>
                </div>
              </div>
            </div>
            <figcaption className="hand mt-3 text-center text-xl text-teal">
              {live ? "A sketch, not a screenshot." : "A sketch, until the real one lands."}
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
