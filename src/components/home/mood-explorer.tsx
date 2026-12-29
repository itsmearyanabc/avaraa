import Link from "next/link";
import { Art, Edge, type ArtName } from "@/components/brand/art";
import { moodById } from "@/data/moods";
import { cx } from "@/lib/format";
import type { Mood } from "@/types";

type Pt = [x: number, y: number];
const poly = (p: Pt[]) => `polygon(${p.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(",")})`;
const run = (n: number, f: (t: number, i: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
/* Each mood is cut to its own outline: a wave, a tablecloth, long grass, party streamers. */
const CUT = {
  wave: poly([...run(48, (t) => [t * 100, 6 + Math.sin(t * Math.PI * 9) * 5]), [100, 99], [58, 100], [0, 98]]),
  card: poly([
    [0, 3],
    [38, 0],
    [100, 2],
    [99.4, 52],
    [100, 98],
    [61, 100],
    [0, 97],
  ]),
  scallop: poly([[0, 0], [100, 1], ...run(48, (t) => [100 - t * 100, 88 + Math.abs(Math.sin(t * Math.PI * 6)) * 12])]),
  grass: poly([...run(30, (t, i) => [t * 100, i % 2 ? 0 : 9 + (i % 3) * 2.5]), [100, 98], [44, 100], [0, 99]]),
  slab: poly([
    [1, 4],
    [52, 0],
    [100, 5],
    [98.5, 100],
    [40, 97],
    [0, 99],
  ]),
  zigzag: poly([[0, 2], [60, 0], [100, 3], ...run(26, (t, i) => [100 - t * 100, i % 2 ? 100 : 91])]),
  bite: poly([
    [0, 3],
    [40, 0],
    ...run(36, (t) => {
      const a = Math.PI - (t * Math.PI) / 2,
        r = 0.88 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.2;
      return [100 + 25 * r * Math.cos(a), 1 + 52 * r * Math.sin(a)];
    }),
    [99.4, 98],
    [50, 100],
    [0, 97],
  ]),
};

interface Look {
  cell: string;
  cut: string;
  tone: string;
  pad: string;
  stage: string;
  art: { name: ArtName; className: string }[];
  front?: boolean;
}
/* Large screens use forty fine columns, so no two pieces end up the same width. */
const LOOK: Record<Mood, Look> = {
  beach: {
    cell: "col-span-2 lg:col-span-13",
    cut: CUT.wave,
    tone: "bg-ocean text-teal",
    pad: "pt-9 pb-6 lg:pt-12 lg:pb-8",
    stage: "h-28 sm:h-44 lg:h-52",
    art: [
      {
        name: "umbrella",
        className: "right-[30%] bottom-[-18%] w-36 -rotate-6 group-hover:rotate-0 lg:right-[34%] lg:w-52",
      },
      { name: "surfboards", className: "right-[4%] bottom-[-22%] w-22 rotate-6 group-hover:rotate-2 lg:w-32" },
    ],
  },
  mountains: {
    cell: "lg:col-span-9",
    cut: CUT.card,
    tone: "bg-[#0a5a50] text-ivory",
    pad: "pt-4 pb-5 lg:pb-7",
    stage: "h-30 sm:h-60 lg:h-52",
    art: [{ name: "mountains", className: "inset-x-0 bottom-[-5%] mx-auto w-full group-hover:-translate-y-1.5" }],
  },
  date: {
    cell: "lg:col-span-8",
    cut: CUT.scallop,
    tone: "bg-[#ff9d80] text-teal",
    pad: "pt-5 pb-9 lg:pb-11",
    stage: "h-30 sm:h-52 lg:h-48",
    art: [
      {
        name: "date",
        className: "inset-x-0 bottom-[-5%] mx-auto w-[74%] sm:w-56 group-hover:-translate-y-1.5 lg:w-[80%]",
      },
    ],
    front: true,
  },
  road: {
    cell: "col-span-2 lg:col-span-10",
    cut: CUT.slab,
    tone: "bg-sun text-teal",
    pad: "pt-7 pb-5 lg:pt-10 lg:pb-8",
    stage: "h-24 sm:h-36 lg:h-40",
    art: [
      {
        name: "road",
        className:
          "right-[4%] bottom-[-16%] w-48 sm:w-64 group-hover:-translate-x-5 lg:inset-x-0 lg:mx-auto lg:w-[86%]",
      },
    ],
    front: true,
  },
  wild: {
    cell: "lg:col-span-9",
    cut: CUT.grass,
    tone: "bg-[#0d4a3c] text-ivory",
    pad: "pt-7 pb-5 lg:pt-9 lg:pb-7",
    stage: "h-32 sm:h-60 lg:h-48",
    art: [{ name: "wild", className: "inset-x-0 bottom-[-12%] mx-auto w-full group-hover:-translate-y-2" }],
  },
  party: {
    cell: "lg:col-span-10",
    cut: CUT.zigzag,
    tone: "bg-teal-deep text-lime",
    pad: "pt-5 pb-9 lg:pb-11",
    stage: "h-38 sm:h-60 lg:h-[14.5rem]",
    art: [
      { name: "party", className: "inset-x-0 bottom-[-5%] mx-auto w-[88%] sm:w-60 group-hover:rotate-3 lg:w-[80%]" },
    ],
  },
  food: {
    cell: "lg:col-span-11",
    cut: CUT.bite,
    tone: "bg-sunset text-teal-deep",
    pad: "pt-7 pb-5 lg:pt-11 lg:pb-8",
    stage: "h-24 sm:h-36 lg:h-36",
    art: [
      { name: "food", className: "inset-x-0 bottom-[-20%] mx-auto w-36 sm:w-60 group-hover:rotate-6 lg:mr-14 lg:w-60" },
    ],
    front: true,
  },
  peace: {
    cell: "lg:col-span-10",
    cut: CUT.card,
    tone: "bg-[#a7e1f4] text-teal",
    pad: "pt-5 pb-5 lg:pt-7 lg:pb-8",
    stage: "h-32 sm:h-56 lg:h-52",
    art: [
      {
        name: "peace",
        className: "inset-x-0 bottom-[-5%] mx-auto w-[92%] sm:w-72 group-hover:-translate-y-1 lg:w-[90%]",
      },
    ],
    front: true,
  },
};
const ORDER: Mood[] = ["beach", "mountains", "date", "road", "wild", "party", "food", "peace"];

export function MoodExplorer() {
  return (
    <section aria-labelledby="mood-title" className="grain relative bg-ivory pt-10 pb-20 lg:pt-14 lg:pb-28">
      <Edge colour="ivory" />
      <div className="wrap">
        <h2 id="mood-title" className="h-xl text-teal">
          What&rsquo;s calling you?
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-7 lg:-mx-3 lg:mt-5 lg:grid-cols-40 lg:gap-x-0 lg:gap-y-9">
          {ORDER.map((id) => {
            const l = LOOK[id],
              m = moodById(id);
            return (
              <li key={m.id} className={cx("flex lg:px-3", l.cell)}>
                <Link
                  href={`/explore?mood=${m.id}`}
                  className="group relative flex w-full flex-col justify-end drop-shadow-[0_5px_4px_rgb(6_38_40/.22)]"
                >
                  <span aria-hidden className={cx("relative block", l.stage)}>
                    {l.art.map((a) => (
                      <Art
                        key={a.name}
                        name={a.name}
                        sizes="(min-width:1024px) 420px, 46vw"
                        className={cx("absolute transition-[translate,rotate] duration-500 ease-paper", a.className)}
                      />
                    ))}
                  </span>
                  <span
                    className={cx("grain relative block px-4 lg:px-6", l.front ? "-z-10" : "z-10", l.tone, l.pad)}
                    style={{ clipPath: l.cut }}
                  >
                    <span className="display block text-[1.45rem] sm:text-3xl lg:text-[1.9rem]">{m.label}</span>
                    <span className="hand mt-1 block text-lg/snug lg:text-xl/snug">{m.line}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
