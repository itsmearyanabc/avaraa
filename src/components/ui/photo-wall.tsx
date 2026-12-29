"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Photo } from "@/components/brand/print";
import { SaveButton } from "@/components/discovery/save-button";
import { photo } from "@/data/photos";
import { cx } from "@/lib/format";
import { Dialog } from "./dialog";

/** Photographs that open into a simple, keyboard-friendly viewer. */
export function PhotoWall({
  ids,
  name,
  href,
  className,
  cells,
  sizes,
}: {
  ids: string[];
  name: string;
  /** Page the photographs belong to. Given one, each can be kept in the scrapbook. */ href?: string;
  className?: string;
  cells: string[];
  sizes: string[];
}) {
  const [at, setAt] = useState<number | null>(null),
    n = ids.length,
    go = (d: number) => setAt((i) => (i === null ? i : (i + d + n) % n));
  return (
    <>
      <ul className={className}>
        {ids.map((id, i) => (
          <li key={id} className={cells[i] ?? "hidden"}>
            <button
              type="button"
              onClick={() => setAt(i)}
              className="group block size-full"
              aria-label={`Open photo ${i + 1} of ${n}: ${photo(id).alt}`}
            >
              <span className="photo-img block size-full">
                <Photo id={id} alt="" sizes={sizes[i] ?? sizes[0]} preload={i === 0} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog
        open={at !== null}
        onClose={() => setAt(null)}
        title={`${name} photos`}
        className="w-[min(64rem,calc(100vw-1.5rem))]! max-h-[calc(100dvh-1.5rem)]!"
      >
        {at !== null && (
          <div
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") go(1);
              if (e.key === "ArrowLeft") go(-1);
            }}
          >
            <div className="relative bg-paper p-2 shadow-md">
              <div className="relative h-[min(66dvh,40rem)] w-full overflow-hidden bg-sand">
                <Photo key={ids[at]} id={ids[at]} sizes="(min-width:1024px) 960px, 96vw" className="object-contain!" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="min-w-0" aria-live="polite">
                <span className="num font-bold">
                  {at + 1} of {n}.
                </span>{" "}
                {photo(ids[at]).alt}
              </p>
              <div className="flex shrink-0 gap-1">
                {href && (
                  <SaveButton
                    bare
                    item={{
                      key: `inspiration:${ids[at]}`,
                      kind: "inspiration",
                      ref: ids[at],
                      title: photo(ids[at]).alt,
                      sub: name,
                      photo: ids[at],
                      href,
                    }}
                  />
                )}
                <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous photo">
                  <ChevronLeft size={24} />
                </button>
                <button type="button" className={cx("icon-btn")} onClick={() => go(1)} aria-label="Next photo">
                  <ChevronRight size={24} />
                </button>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
