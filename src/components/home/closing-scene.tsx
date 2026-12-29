import Link from "next/link";
import { Art, Edge, Strip } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { FlightPath } from "@/components/brand/flight";
import { Reveal, Scene } from "@/components/brand/scene";

/** Sunset. The aeroplane that took off in the hero lands here. */
export function ClosingScene() {
  return (
    <section aria-labelledby="closing-title" className="grain relative isolate overflow-x-clip bg-[#ffb079]">
      <Edge colour="dusk" />
      <Scene className="absolute inset-0 -z-10 overflow-clip">
        <div className="absolute inset-0 bg-[linear-gradient(#ffb079_0,#ffd08f_46%,#ffe3a6_70%)]" />
        <Art
          name="sun"
          sizes="420px"
          className="loop a-spin absolute bottom-[9.5rem] left-1/2 -ml-34 w-68 lg:bottom-[6.5rem] lg:-ml-48 lg:w-[24rem]"
          style={{ "--dur": "110s" } as React.CSSProperties}
        />
        <Art
          name="gull"
          sizes="80px"
          className="loop a-bob absolute top-[46%] left-[78%] w-14 lg:top-[42%] lg:left-[76%] lg:w-20"
        />
        <Art
          name="gull"
          sizes="60px"
          className="loop a-bob absolute top-[36%] left-[83%] hidden w-14 -scale-x-100 lg:block"
          style={{ "--dur": "5s" } as React.CSSProperties}
        />
        <Strip name="dusk-1" tile={1300} dur={66} className="bottom-0 h-[19rem] lg:h-[20rem]" />
        <Strip name="dusk-2" tile={1200} dur={54} reverse className="bottom-0 h-[15.4rem] lg:h-[16rem]" />
        <Strip name="dusk-3" tile={1200} dur={46} className="bottom-0 h-[11.8rem] lg:h-[12rem]" />
        <Strip name="sand" tile={1600} still className="bottom-0 h-[8.6rem] lg:h-[8.4rem]" />
      </Scene>
      <div className="wrap relative flex min-h-[46rem] flex-col items-center pt-16 text-center lg:min-h-[50rem] lg:pt-24">
        <h2 id="closing-title" className="display text-[clamp(2.7rem,8vw,6.75rem)] text-teal">
          Somewhere is waiting.
        </h2>
        <p className="mt-4 text-xl font-medium lg:text-2xl">Let&rsquo;s get you out there.</p>
        <Link href="/plan" className="btn mt-7 min-h-14 px-7 text-lg">
          Plan my next adventure
        </Link>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-[13rem] max-w-5xl">
          <Art
            name="suitcase"
            sizes="230px"
            className="absolute bottom-10 left-6 w-36 -rotate-3 sm:left-[14%] lg:w-52"
          />
          <Reveal kind="drop" from={10} className="absolute right-4 bottom-12 sm:right-[14%]">
            <div className="sheet w-40 rotate-6 px-4 py-3 text-left sm:w-48">
              <p className="hand text-xl/snug text-teal">
                Pack a little.
                <br />
                Live a lot.
              </p>
              <Doodle name="heart" className="mt-1 ml-auto h-6 text-sunset" />
            </div>
          </Reveal>
          <Art name="starfish" sizes="60px" className="absolute bottom-8 left-[52%] w-12 rotate-12" />
        </div>
      </div>
      <FlightPath
        className="absolute bottom-[3.4rem] left-1/2 hidden w-[90rem] -translate-x-1/2 lg:block"
        box={[1440, 520]}
        d="M-60 60 C170 -20 250 190 190 238 C120 288 92 170 210 170 C420 168 560 420 742 396"
        plane={86}
        dur={5}
        colour="#014046"
      />
      <FlightPath
        className="absolute bottom-[8.5rem] left-0 w-full max-w-[30rem] lg:hidden"
        box={[390, 260]}
        d="M-30 30 C80 -10 140 70 90 96 C50 116 40 64 100 66 C190 70 210 190 262 196"
        plane={54}
        dur={4}
        stroke={3.4}
        dash="1 9"
        colour="#014046"
      />
    </section>
  );
}
