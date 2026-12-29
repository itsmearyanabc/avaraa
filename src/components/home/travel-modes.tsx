import Link from "next/link";
import { Edge, Tape } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Photo } from "@/components/brand/print";
import { cx } from "@/lib/format";

type Mode = {
  title: string;
  line: string;
  photo: string;
  href: string;
  cell: string;
  ratio: string;
  tilt: number;
  tape?: "lime" | "sunset" | "ocean" | "sun";
  sizes?: string;
  position?: string;
};
const MODES: Mode[] = [
  {
    title: "Friends",
    line: "Plans that actually leave the group chat",
    photo: "mode-friends",
    href: "/plan?q=A+trip+with+friends,+3+days&type=friends&people=4",
    cell: "col-span-2 lg:col-start-1 lg:col-end-6 lg:row-start-1",
    ratio: "aspect-[3/2]",
    tilt: -1.8,
    tape: "sun",
    sizes: "(min-width:1024px) 500px, 92vw",
  },
  {
    title: "Solo",
    line: "Nobody to wait for",
    photo: "mode-solo",
    href: "/plan?q=A+solo+trip,+3+days&type=solo&people=1",
    cell: "lg:col-start-6 lg:col-end-9 lg:row-start-1 lg:mt-20",
    ratio: "aspect-square",
    tilt: 2.2,
  },
  {
    title: "Couple",
    line: "Share the window seat",
    photo: "mode-couple",
    position: "8% 50%",
    href: "/plan?q=A+trip+for+two,+3+days&type=couple&people=2",
    cell: "mt-6 lg:mt-2 lg:col-start-9 lg:col-end-13 lg:row-start-1",
    ratio: "aspect-square lg:aspect-[4/3]",
    tilt: 1.2,
    tape: "lime",
    sizes: "(min-width:1024px) 390px, 46vw",
  },
  {
    title: "Family",
    line: "Snacks for everyone",
    photo: "mode-family",
    href: "/plan?q=A+family+trip,+4+days&type=family&people=4",
    cell: "lg:col-start-1 lg:col-end-4 lg:row-start-2 lg:ml-6",
    ratio: "aspect-square",
    tilt: 1.6,
    tape: "ocean",
  },
  {
    title: "Organised group",
    line: "New people, same bus",
    photo: "mode-group",
    href: "/plan?q=A+group+trip,+5+days&type=group&people=8",
    cell: "mt-6 lg:mt-0 lg:col-start-4 lg:col-end-8 lg:row-start-2 lg:-mt-2",
    ratio: "aspect-square lg:aspect-[4/3]",
    tilt: -1.4,
    sizes: "(min-width:1024px) 390px, 46vw",
  },
  {
    title: "Travel agency",
    line: "Let someone else hold the clipboard",
    photo: "mode-agency",
    href: "/agencies",
    cell: "lg:col-start-8 lg:col-end-11 lg:row-start-2 lg:mt-4",
    ratio: "aspect-square",
    tilt: 2,
    tape: "sunset",
  },
  {
    title: "Surprise me",
    line: "Bag first, questions later",
    photo: "mode-surprise",
    href: "/plan?q=Surprise+me",
    cell: "mt-6 lg:mt-24 lg:col-start-11 lg:col-end-13 lg:row-start-2",
    ratio: "aspect-square lg:aspect-[3/4]",
    tilt: -3,
  },
];

export function TravelModes() {
  return (
    <section aria-labelledby="modes-title" className="grain relative bg-ivory pt-10 pb-20 lg:pt-16 lg:pb-32">
      <Edge colour="ivory" />
      <div className="wrap">
        <div className="relative w-fit">
          <h2 id="modes-title" className="h-xl text-teal">
            <span className="block">Your trip.</span>Your kind of people.
          </h2>
          <Doodle name="arrowDown" className="absolute top-[45%] left-full ml-6 hidden h-28 text-sunset lg:block" />
        </div>
        <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-6 lg:mt-12 lg:grid-cols-12 lg:gap-x-7 lg:gap-y-12">
          {MODES.map((m) => (
            <li key={m.title} className={m.cell}>
              <Link href={m.href} className="group block">
                <span
                  className="photo relative block pb-[0.6rem] transition-[rotate,translate] duration-500 ease-paper group-hover:-translate-y-1.5 group-hover:rotate-0!"
                  style={{ rotate: `${m.tilt}deg` }}
                >
                  {m.tape && <Tape colour={m.tape} className="-top-4 left-1/2 -ml-13 -rotate-3" />}
                  <span className={cx("photo-img block", m.ratio)}>
                    <Photo
                      id={m.photo}
                      alt=""
                      position={m.position}
                      sizes={m.sizes ?? "(min-width:1024px) 290px, 46vw"}
                    />
                  </span>
                </span>
                <span className="display mt-3 block text-2xl text-teal lg:text-[1.75rem]">{m.title}</span>
                <span className="hand block text-lg/snug text-ink-soft">{m.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
