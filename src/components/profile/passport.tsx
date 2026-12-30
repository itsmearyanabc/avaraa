"use client";
import Link from "next/link";
import { Art } from "@/components/brand/art";
import { PassportStamp } from "@/components/brand/stamp";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { useMe } from "@/hooks/use-account";
import { MONTHS, parseDay } from "@/lib/format";
import { tripHref } from "@/lib/site";
import { persona } from "@/lib/travel-dna";
import { stageOf } from "@/lib/trip-stage";
import { useAvara } from "@/store";

const INK = ["#0a6f6c", "#b93a14", "#014046", "#7a5a00"],
  TILT = [-14, 9, -6, 16, -10, 5];
/** Where each stamp lands on the page, as left and top percentages. Slightly untidy, like a real one. */
const SPOT = [
  [4, 6],
  [52, 2],
  [28, 38],
  [66, 44],
  [2, 60],
  [42, 72],
] as const;

/** Fine wavy lines printed under the page, the way official paper has them. */
const Guilloche = () => (
  <svg
    aria-hidden
    className="absolute inset-0 -z-[1] size-full text-ocean-deep opacity-[0.16]"
    preserveAspectRatio="xMidYMid slice"
    viewBox="0 0 400 300"
    fill="none"
    stroke="currentColor"
    strokeWidth="0.8"
  >
    {Array.from({ length: 22 }, (_, i) => (
      <path
        key={i}
        d={`M-10 ${i * 15 - 10} q26 ${i % 2 ? 16 : -16} 52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0 t52 0`}
      />
    ))}
  </svg>
);

/** Open at the photo page: who someone is on the left, where they've been on the right. Stamps come from their own trips. */
export function Passport() {
  const user = useMe(),
    prefs = useAvara((s) => s.prefs),
    trips = useAvara((s) => s.trips),
    who = persona(prefs.dna);
  const stamps = trips.filter((t) => ["completed", "upcoming"].includes(stageOf(t))).slice(0, 6);
  return (
    <section
      aria-label="Your travel passport"
      className="relative grid shadow-[0_2px_2px_rgb(6_38_40/.2),0_26px_44px_-22px_rgb(6_38_40/.65)] md:grid-cols-2"
      style={{ borderRadius: "10px 14px 11px 15px" }}
    >
      <div className="sheet relative isolate overflow-hidden rounded-[inherit] px-5 pt-6 pb-7 shadow-none! max-md:rounded-b-none md:rounded-r-none sm:px-8">
        <Guilloche />
        <div className="flex gap-5 sm:gap-7">
          <div className="grid aspect-[4/5] w-[32%] max-w-[9.5rem] shrink-0 place-items-end justify-center overflow-hidden bg-ocean shadow-[inset_0_0_0_5px_#fffdf3,0_0_0_1.5px_#d9cda6]">
            <Art name={who.art} sizes="160px" className="mb-2.5 max-h-[82%] w-[82%] object-contain object-bottom" />
          </div>
          <dl className="min-w-0 space-y-2.5">
            <div>
              <dt className="text-sm text-ink-soft">Name</dt>
              <dd className="h-md text-teal [overflow-wrap:anywhere]">{user?.name ?? "No name yet"}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Starts from</dt>
              <dd className="font-bold">{cityById(prefs.homeCity).name}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-soft">Known as</dt>
              <dd className="font-bold">{who.name}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-5 border-t-2 border-dashed border-line pt-3 text-[0.9375rem] text-ink-soft">
          {user ? (
            user.provenance === "live" ? (
              "Kept in your account, so your stamps come along to every device."
            ) : (
              "A demo profile, kept on this device."
            )
          ) : (
            <>
              You&rsquo;re travelling without a name.{" "}
              <Link href="/sign-up" className="link font-semibold text-teal">
                Add one
              </Link>
              , or don&rsquo;t. Everything works either way.
            </>
          )}
        </p>
      </div>
      <div className="sheet relative isolate min-h-[17rem] overflow-hidden rounded-[inherit] shadow-none! max-md:rounded-t-none max-md:border-t-2 max-md:border-dashed max-md:border-line md:rounded-l-none">
        <Guilloche />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-[2] hidden w-10 bg-gradient-to-r from-[rgb(6_38_40/.22)] to-transparent md:block"
        />
        <h2 className="sr-only">Stamps</h2>
        {stamps.length > 0 && (
          <Link
            href="/travels"
            className="link absolute right-5 bottom-2 z-[3] inline-flex min-h-11 items-center font-semibold text-teal"
          >
            Trips and badges
          </Link>
        )}
        {stamps.length ? (
          <ul className="absolute inset-4 sm:inset-6">
            {stamps.map((t, i) => {
              const d = t.startDate ? parseDay(t.startDate) : null,
                place = destinationBySlug(t.destinations[0])!.name;
              return (
                <li
                  key={t.id}
                  className="absolute w-[34%] max-w-[8.5rem] transition-transform hover:scale-105"
                  style={{ left: `${SPOT[i][0]}%`, top: `${SPOT[i][1]}%` }}
                >
                  <PassportStamp
                    top={place.toUpperCase().slice(0, 14)}
                    bottom={d ? `${MONTHS[d.getMonth()].toUpperCase()} ${d.getFullYear()}` : "SOMEDAY"}
                    colour={INK[i % 4]}
                    tilt={TILT[i]}
                  />
                  <Link
                    href={tripHref(t.id)}
                    aria-label={`${place}${d ? ` ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : ""}: ${t.title}`}
                    className="absolute inset-0 rounded-full"
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center">
            <div>
              <div
                aria-hidden
                className="mx-auto size-28 -rotate-6 rounded-full border-[3px] border-dashed border-[#c9b988]"
              />
              <p className="mt-4 font-semibold">Your first stamp goes here</p>
              <Link href="/plan" className="link inline-flex min-h-11 items-center font-semibold text-teal">
                Plan a trip
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
