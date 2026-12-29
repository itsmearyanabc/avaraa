import { isSample } from "@/lib/format";
import type { Review } from "@/types";
import { DemoTag } from "./feedback";

/** Reviews from completed bookings. We would rather show none than invent some. */
export function Reviews({ list, what }: { list: Review[]; what: string }) {
  if (!list.length)
    return (
      <p className="border-2 border-dashed border-line px-5 py-6 text-ink-soft">
        <strong className="block text-ink">No reviews yet</strong>Only people who&rsquo;ve completed a booking can
        review {what}, so this stays empty until someone has.
      </p>
    );
  return (
    <ul className="space-y-5">
      {list.map((r) => (
        <li key={r.id}>
          <p className="font-bold">
            {r.author} <span className="num font-normal text-ink-soft">{r.rating} out of 5</span>
          </p>
          <p>{r.text}</p>
          {isSample(r) && <DemoTag>Sample review</DemoTag>}
        </li>
      ))}
    </ul>
  );
}
