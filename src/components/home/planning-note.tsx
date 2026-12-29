"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Art, Tape } from "@/components/brand/art";
import { PassportStamp } from "@/components/brand/stamp";
import { summarise, toQuery, TripDetailsDialog, type Details } from "@/components/planner/trip-details";
import { useStill, useTypedEarly } from "@/hooks";
import { cx } from "@/lib/format";
import { asset } from "@/lib/site";

const IDEAS = [
  "Plan a 3-day Goa trip under ₹15,000",
  "Where should I go this weekend?",
  "Mujhe pahad jaana hai, 4 din",
  "I need a break from everything",
];

/** The planning input, written on a page torn from a travel journal. One sentence is enough. */
export function PlanningNote({ className }: { className?: string }) {
  const router = useRouter(),
    still = useStill(),
    [text, setText] = useState(""),
    [idea, setIdea] = useState(0),
    [focus, setFocus] = useState(false),
    [open, setOpen] = useState(false),
    [details, setDetails] = useState<Details>({}),
    [leaving, setLeaving] = useState(false),
    box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (text || focus || still) return;
    const t = setInterval(() => setIdea((i) => (i + 1) % IDEAS.length), 3600);
    return () => clearInterval(t);
  }, [text, focus, still]);
  useTypedEarly(box, setText);
  const slips = summarise(details);
  const go = () => {
    if (!text.trim() && !slips.length) {
      setText(IDEAS[idea]);
      box.current?.focus();
      return;
    }
    setLeaving(true);
    router.push(`/plan?${toQuery(text || (details.to ? "" : "Surprise me"), details)}`);
  };
  return (
    <form
      action={asset("/plan")}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      className={cx("relative", className)}
      aria-label="Plan a trip"
    >
      <Tape colour="sunset" className="-top-5 left-8 -rotate-6" />
      <div
        className="sheet grain px-4 pt-6 pb-4 sm:px-6 sm:pt-7 sm:pb-5"
        style={{
          clipPath: "polygon(0 1.5%, 32% 0, 68% 1%, 100% 0, 99.6% 48%, 100% 99%, 61% 100%, 24% 98.8%, 0.4% 100%)",
        }}
      >
        <PassportStamp
          top="LIFE HAPPENS"
          bottom="OUTSIDE"
          sub="SINCE FRIDAY"
          className="absolute -top-2 -right-3 hidden w-34 opacity-70 sm:block"
          colour="#b93a14"
          tilt={14}
        />
        <label htmlFor="plan-box" className="font-bold text-teal">
          Tell Avara what you feel like doing
        </label>
        <textarea
          ref={box}
          id="plan-box"
          name="q"
          data-inset
          rows={2}
          value={text}
          placeholder={IDEAS[idea]}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              go();
            }
          }}
          className="hand ruled mt-1 block w-full resize-none sm:pr-28 bg-transparent text-[1.4rem] text-ink outline-none placeholder:text-[#5d716e] sm:text-[1.55rem]"
        />
        {slips.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Trip details">
            {slips.map((s) => (
              <li
                key={s.key}
                className="flex items-center gap-0.5 rounded-[4px_7px_4px_6px] bg-lime/55 pl-2.5 text-[0.9375rem] font-semibold text-teal"
              >
                {s.label}
                <button
                  type="button"
                  className="grid size-8 place-items-center"
                  aria-label={`Remove ${s.label}`}
                  onClick={() => setDetails({ ...details, [s.key]: undefined })}
                >
                  <X size={15} strokeWidth={2.8} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn-ghost -ml-2 px-2 whitespace-nowrap text-teal sm:px-3.5"
          >
            <SlidersHorizontal size={18} strokeWidth={2.4} aria-hidden className="hidden xs:block" /> Add details
          </button>
          <button
            type="submit"
            disabled={leaving}
            className="btn group/send gap-1.5 pr-3 pl-3.5 whitespace-nowrap sm:gap-2 sm:pr-4 sm:pl-5"
          >
            Plan with Avara
            <Art
              name="plane"
              sizes="60px"
              className={cx(
                "h-7 w-auto brightness-[0.28] transition-transform duration-500 ease-paper",
                leaving
                  ? "translate-x-16 -translate-y-8"
                  : "group-hover/send:translate-x-1 group-hover/send:-translate-y-1",
              )}
            />
          </button>
        </div>
      </div>
      <TripDetailsDialog open={open} onClose={() => setOpen(false)} value={details} onChange={setDetails} />
    </form>
  );
}
