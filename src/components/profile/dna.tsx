"use client";
import Link from "next/link";
import { Art } from "@/components/brand/art";
import { Print } from "@/components/brand/print";
import { Button } from "@/components/ui/button";
import { Range } from "@/components/ui/form";
import { matches, persona, strands, tierOf } from "@/lib/travel-dna";
import { useMounted } from "@/hooks";
import { useAvara } from "@/store";
import type { TravelDNA } from "@/types";

const X = [38, 104, 170, 236],
  y = (v: number) => 98 - v * 0.72;
/** Smooth thread through the beads, so the bracelet bends as the sliders move. */
function thread(v: number[]) {
  const p = [[-14, 60], ...v.map((n, i) => [X[i], y(n)]), [290, 60]];
  return p.slice(1).reduce((d, [x, h], i) => {
    const [px, ph] = p[i],
      m = (px + x) / 2;
    return `${d} C${m} ${ph} ${m} ${h} ${x} ${h}`;
  }, `M${p[0][0]} ${p[0][1]}`);
}

/** Four beads on a string. Each one sits higher the further right its slider is. */
function Bracelet({ dna }: { dna: TravelDNA }) {
  const v = strands.map((s) => dna[s.id]),
    d = thread(v);
  return (
    <svg
      viewBox="0 0 276 120"
      className="block h-auto w-full overflow-hidden"
      role="img"
      aria-label={`Travel DNA bracelet: ${strands.map((s, i) => `${s.label.toLowerCase()} ${v[i]} out of 100`).join(", ")}`}
    >
      <path d={d} fill="none" stroke="#062628" strokeOpacity="0.22" strokeWidth="6" transform="translate(1 4)" />
      <path d={d} fill="none" stroke="#fef5d3" strokeWidth="5.5" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#cbb981" strokeWidth="5.5" strokeDasharray="1.5 6" />
      {strands.map((s, i) => (
        <g key={s.id} transform={`translate(${X[i]} ${y(v[i])})`}>
          <circle r="16.5" cx="1" cy="4" fill="#062628" opacity="0.25" />
          <path
            d="M-16 -2 C-15 -12 -7 -17 2 -16 C12 -15 17 -7 16 2 C15 12 7 17 -2 16 C-12 15 -17 8 -16 -2 Z"
            fill={s.colour}
            stroke="#012e33"
            strokeWidth="2.6"
          />
          <path
            d="M-8 -7 C-5 -10 -1 -11 3 -10"
            fill="none"
            stroke="#fffdf3"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      ))}
    </svg>
  );
}

/** Luggage tag with a nickname for how someone travels. */
function PersonaTag({ dna }: { dna: TravelDNA }) {
  const who = persona(dna),
    toast = useAvara((s) => s.toast);
  const share = async () => {
    const text = `My travel type: ${who.name}. ${who.line}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches)
        return await navigator.share({ title: "Travel DNA", text });
      await navigator.clipboard.writeText(text);
      toast("Copied. Paste it in the group chat.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("Couldn't copy that.");
    }
  };
  return (
    <div
      className="on-dark grain relative bg-teal pt-11 text-ivory shadow-[0_22px_34px_-18px_rgb(6_38_40/.75)] lg:rotate-1"
      style={{ borderRadius: "34px 38px 10px 12px" }}
    >
      <span
        aria-hidden
        className="absolute top-4 left-1/2 size-7 -translate-x-1/2 rounded-full bg-sand shadow-[0_0_0_5px_#ff7248,inset_0_2px_3px_rgb(6_38_40/.4)]"
      />
      <div className="px-6 pt-3 sm:px-8">
        <Bracelet dna={dna} />
      </div>
      <div className="flex items-end gap-4 px-6 pt-4 pb-7 sm:px-8" aria-live="polite">
        <div className="flex-1">
          <p className="text-ivory/80">You travel like a</p>
          <h3 className="display mt-1 text-[clamp(2rem,3.4vw,2.75rem)] text-lime">{who.name}</h3>
          <p className="mt-2.5 text-lg/snug">{who.line}</p>
          <Button look="paper" small className="mt-5" onClick={() => void share()}>
            Tell the group chat
          </Button>
        </div>
        <Art name={who.art} sizes="140px" className="hidden h-32 w-auto xs:block" />
      </div>
    </div>
  );
}

export function TravelDna() {
  const prefs = useAvara((s) => s.prefs),
    setPrefs = useAvara((s) => s.setPrefs),
    personal = useAvara((s) => s.privacy.personalise),
    mounted = useMounted(),
    month = mounted ? new Date().getMonth() + 1 : 1;
  const set = (id: keyof TravelDNA, n: number) =>
    setPrefs({ dna: { ...prefs.dna, [id]: n }, ...(id === "comfort" ? { tier: tierOf(n) } : {}) });
  return (
    <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div>
        <h2 className="h-lg text-teal">Your travel DNA</h2>
        <p className="mt-2 max-w-lg text-lg">
          {personal ? (
            "Slide until it sounds like you. New plans follow it straight away."
          ) : (
            <>
              Personal suggestions are off, so plans ignore this for now.{" "}
              <Link href="/settings/privacy" className="link font-semibold">
                Change that
              </Link>
            </>
          )}
        </p>
        <div className="mt-7 space-y-6">
          {strands.map((s) => (
            <div key={s.id}>
              <Range
                label={s.label}
                value={prefs.dna[s.id]}
                min={0}
                max={100}
                step={1}
                onChange={(n) => set(s.id, n)}
                format={s.says}
              />
              <div aria-hidden className="hand -mt-1 flex justify-between text-lg text-ink-soft">
                <span>{s.low}</span>
                <span>{s.high}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <PersonaTag dna={prefs.dna} />
      <div className="lg:col-span-2">
        <h3 className="h-md text-teal">Places that suit you</h3>
        <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:gap-x-9">
          {matches(prefs, month).map((d, i) => (
            <li key={d.slug} className="max-sm:last:hidden">
              <Link href={`/destinations/${d.slug}`} className="group block">
                <Print
                  id={d.photos[0]}
                  alt=""
                  ratio="4/3"
                  tilt={[-1.6, 1.2, -0.8][i]}
                  sizes="(min-width:1024px) 380px, 45vw"
                  caption={
                    <>
                      <strong className="font-bold">{d.name}.</strong> {d.note}
                    </>
                  }
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
