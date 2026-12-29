import type { Metadata } from "next";
import Image from "next/image";
import { PageHead, Sheet } from "@/components/layout/page-head";
import { photo } from "@/data/photos";
import cutouts from "@/data/cutouts.generated.json";
import credits from "@/data/photo-credits.generated.json";
import type { Credit } from "@/types";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Who took every photograph on Avara, and the licence each one is used under.",
};

/** What was done to a cutout beyond trimming its background. Open licences ask for changes to be noted. */
const CHANGED: Record<string, string> = { ambassador: "Background removed, number plate redrawn to read आवारा." };

function Row({
  src,
  w,
  h,
  alt,
  c,
  change,
}: {
  src: string;
  w: number;
  h: number;
  alt: string;
  c: Credit;
  change?: string;
}) {
  const free = /public domain|cc0/i.test(c.licence);
  return (
    <li className="flex gap-4 py-4">
      <span className="grid h-20 w-24 shrink-0 place-items-center overflow-hidden bg-sand">
        <Image src={src} width={w} height={h} alt={alt} sizes="96px" quality={60} className="size-full object-cover" />
      </span>
      <div className="min-w-0 text-[0.9375rem] [overflow-wrap:anywhere]">
        <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="link font-semibold">
          {c.title.replace(/\.(jpe?g|png)$/i, "")}
        </a>
        <p>{c.author}</p>
        <p className="text-ink-soft">
          {free || !c.licenceUrl ? (
            c.licence
          ) : (
            <a
              href={c.licenceUrl}
              target="_blank"
              rel="noreferrer license"
              className="underline decoration-line decoration-2 underline-offset-3 hover:decoration-ocean"
            >
              {c.licence}
            </a>
          )}
          {change && `. ${change}`}
        </p>
      </div>
    </li>
  );
}

export default function CreditsPage() {
  const list = Object.entries(credits as Record<string, Credit>);
  return (
    <>
      <PageHead
        title="Thank you for the photos"
        lead={`${list.length + Object.keys(cutouts).length} photographs, shared by the people who were there.`}
        tone="ocean"
      />
      <Sheet>
        <div className="wrap pt-10 pb-24 lg:pt-14 lg:pb-32">
          <p className="max-w-2xl text-lg">
            All of them come from Wikimedia Commons. We resized and cropped each one, and nothing here means the
            photographers endorse Avara. Pictures under a share-alike licence stay under that licence, crops included.
          </p>
          <h2 className="h-lg mt-12 text-teal">Places and moments</h2>
          <ul className="mt-3 grid gap-x-10 divide-line sm:grid-cols-2 xl:grid-cols-3">
            {list.map(([id, c]) => {
              const p = photo(id);
              return <Row key={id} src={p.src} w={p.width} h={p.height} alt={p.alt} c={c} />;
            })}
          </ul>
          <h2 className="h-lg mt-14 text-teal">Cutouts</h2>
          <ul className="mt-3 grid gap-x-10 sm:grid-cols-2 xl:grid-cols-3">
            {Object.values(cutouts).map((c) => (
              <Row
                key={c.id}
                src={`/cutouts/${c.id}.webp`}
                w={c.width}
                h={c.height}
                alt=""
                c={c}
                change={CHANGED[c.id] ?? "Background removed, white paper edge added."}
              />
            ))}
          </ul>
          <h2 className="h-lg mt-14 text-teal">Everything else</h2>
          <ul className="mt-4 max-w-2xl space-y-2.5">
            <li>
              <strong>Typefaces.</strong> Bagel Fat One, DM Sans, Kalam and Hind, all under the SIL Open Font Licence.
            </li>
            <li>
              <strong>Interface icons.</strong> Lucide, under the ISC licence.
            </li>
            <li>
              <strong>Paper illustrations, textures, doodles and maps.</strong> Made for Avara. The outline of India is
              from Natural Earth, which is in the public domain.
            </li>
          </ul>
        </div>
      </Sheet>
    </>
  );
}
