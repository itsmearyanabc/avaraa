"use client";
import Link from "next/link";
import { FolderInput, X } from "lucide-react";
import { Tape } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { Photo } from "@/components/brand/print";
import { STOCK } from "@/components/discovery/event-ticket";
import { cityById } from "@/data/cities";
import { eventBySlug } from "@/data/events";
import { cx } from "@/lib/format";
import { useAvara } from "@/store";
import type { SavedItem } from "@/types";

const SIZES = "(min-width:1024px) 380px, (min-width:640px) 46vw, 92vw";
const link = "after:absolute after:inset-0 after:content-['']";
export interface PieceProps {
  item: SavedItem;
  tilt: number;
  tape?: "lime" | "sunset" | "ocean" | "sun";
}

/** Where to keep it, and a way to let it go. Always straight, always in the same place. */
function Controls({ item, className }: { item: SavedItem; className?: string }) {
  const collections = useAvara((s) => s.collections),
    move = useAvara((s) => s.moveSaved),
    toggle = useAvara((s) => s.toggleSave),
    toast = useAvara((s) => s.toast);
  return (
    <div className={cx("relative z-10 flex items-center gap-1", className)}>
      <label className="relative flex min-h-11 min-w-0 flex-1 items-center gap-2 text-[0.9375rem] font-semibold">
        <FolderInput size={18} strokeWidth={2.2} aria-hidden className="shrink-0" />
        <span className="sr-only">Collection for {item.title}</span>
        <select
          value={item.collection ?? ""}
          onChange={(e) => {
            move(item.key, e.target.value || undefined);
            toast(e.target.value ? `Moved to ${e.target.value}` : "Taken out of its collection");
          }}
          className="min-h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md bg-transparent underline decoration-line decoration-2 underline-offset-4 hover:decoration-teal"
        >
          <option value="">Loose page</option>
          {collections.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <button type="button" className="icon-btn" aria-label={`Remove ${item.title}`} onClick={() => toggle(item)}>
        <X size={19} strokeWidth={2.4} />
      </button>
    </div>
  );
}

/** Each kind of saved thing is a different scrap: a print, a key card, a ticket, a recipe note, a torn list, a bare photograph. */
export function Piece({ item, tilt, tape }: PieceProps) {
  const title = (
    <Link href={item.href} className={link}>
      {item.title}
    </Link>
  );
  if (item.kind === "event") {
    const e = eventBySlug(item.ref);
    return (
      <article
        className={cx(
          "ticket grain group relative text-teal-deep [--at:100%] [--n:0px]",
          e ? STOCK[e.category] : "bg-sun",
        )}
      >
        <div className="photo-img h-36">
          <Photo id={item.photo ?? "event-concert"} alt="" sizes={SIZES} />
        </div>
        <div className="border-t-3 border-dotted border-teal-deep/50 px-4 pt-3 pb-1">
          <p className="text-sm font-bold">{e?.category ?? "Event"}</p>
          <h3 className="display text-[1.6rem]">{title}</h3>
          <p className="font-medium">{e ? `${e.venue}, ${cityById(e.city).name}` : item.sub}</p>
          <Controls item={item} />
        </div>
      </article>
    );
  }
  if (item.kind === "food")
    return (
      <article className="sheet group relative px-5 pt-4 pb-1" style={{ rotate: `${tilt * 0.4}deg` }}>
        <Tape colour={tape ?? "sun"} className="-top-4 left-6 -rotate-6" />
        <div className="ruled pt-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="hand text-2xl leading-8 text-teal">{title}</h3>
            <Doodle name="star" className="mt-1 size-7 shrink-0 text-sunset" />
          </div>
          <p className="leading-8 text-ink-soft">{item.sub}</p>
        </div>
        <Controls item={item} />
      </article>
    );
  if (item.kind === "experience")
    return (
      <article
        className="group relative flex gap-4 bg-sky px-4 pt-4 pb-1 shadow-[0_10px_20px_-12px_rgb(6_38_40/.5)]"
        style={{ rotate: `${tilt * 0.4}deg` }}
      >
        {item.photo && (
          <div className="photo-img mt-1 size-20 shrink-0 shadow-[0_0_0_4px_var(--color-paper)]">
            <Photo id={item.photo} alt="" sizes="80px" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-lg/snug font-bold text-teal">{title}</h3>
          <p>{item.sub}</p>
          <Controls item={item} />
        </div>
      </article>
    );
  if (item.kind === "stay")
    return (
      <article className="sheet group relative">
        <div className="photo-img aspect-[3/2]">
          <Photo id={item.photo ?? "stay-hut"} alt="" sizes={SIZES} />
        </div>
        <div className="px-4 pt-3 pb-1">
          <h3 className="display text-[1.55rem] text-teal">{title}</h3>
          <p className="text-ink-soft">{item.sub}</p>
          <Controls item={item} />
        </div>
      </article>
    );
  if (item.kind === "inspiration")
    return (
      <article className="group relative" style={{ rotate: `${tilt * 0.5}deg` }}>
        <Tape colour={tape ?? "ocean"} className="-top-3 left-1/2 -ml-13 rotate-2" />
        <div className="photo-img aspect-[4/5] shadow-[0_12px_24px_-12px_rgb(6_38_40/.6)]">
          <Photo id={item.photo ?? "goa"} sizes={SIZES} />
        </div>
        <h3 className="mt-2 font-semibold text-teal">{title}</h3>
        <Controls item={item} />
      </article>
    );
  return (
    <article className="group relative">
      <div
        className="photo relative transition-[rotate] duration-500 ease-paper group-hover:rotate-0!"
        style={{ rotate: `${tilt}deg` }}
      >
        {tape && <Tape colour={tape} className="-top-4 left-1/2 -ml-13" style={{ rotate: `${-tilt * 1.5}deg` }} />}
        <div className="photo-img aspect-[5/4]">
          <Photo id={item.photo ?? "goa"} alt="" sizes={SIZES} />
        </div>
        <h3 className="display px-1 pt-2.5 pb-3 text-[1.9rem] text-teal">{title}</h3>
      </div>
      <p className="mt-2.5 px-1 text-ink-soft">{item.sub}</p>
      <Controls item={item} className="px-1" />
    </article>
  );
}
