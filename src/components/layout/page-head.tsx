import type { ReactNode } from "react";
import { Edge } from "@/components/brand/art";
import { cx } from "@/lib/format";

const TONE = {
  sky: "bg-sky text-ink",
  sand: "bg-sand text-ink",
  sun: "bg-sun text-ink",
  ocean: "bg-ocean text-teal-deep",
  sunset: "bg-[#ffb079] text-ink",
  teal: "on-dark bg-teal text-ivory",
  ivory: "bg-ivory text-ink",
} as const;
export type Tone = keyof typeof TONE;

/**
 * Opening band for inner pages. Quieter than the homepage: one colour of paper, a headline, and one small scene.
 * Art gets the right 36% from tablets up. Size its pieces in percentages so the scene scales with that space.
 */
export function PageHead({
  title,
  lead,
  tone = "sky",
  art,
  children,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  tone?: Tone;
  art?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cx("grain relative isolate overflow-x-clip", TONE[tone], className)}>
      <div className="wrap relative pt-12 pb-14 lg:pt-16 lg:pb-20">
        {art && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-[clamp(1.125rem,4vw,3rem)] -z-10 hidden w-[36%] md:block"
          >
            {art}
          </div>
        )}
        {/* The words keep to their own side, so the art can never run underneath them. */}
        <div className={art ? "md:max-w-[62%]" : undefined}>
          <h1 className={cx("h-xl", tone === "teal" ? "text-lime" : "text-teal")}>{title}</h1>
          {lead && <p className="mt-3 max-w-xl text-lg">{lead}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}

/** Main sheet that slides over the header with a torn top edge. */
export const Sheet = ({
  children,
  className,
  colour = "ivory",
  id,
}: {
  children: ReactNode;
  className?: string;
  colour?: "ivory" | "white" | "sand" | "sky";
  id?: string;
}) => (
  <section
    id={id}
    className={cx(
      "relative",
      colour === "ivory" ? "bg-ivory" : colour === "white" ? "bg-paper" : colour === "sky" ? "bg-sky" : "bg-sand",
      className,
    )}
  >
    <Edge colour={colour} />
    {children}
  </section>
);
