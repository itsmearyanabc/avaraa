import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { computeBudget, legTo } from "@/lib/budget";
import { uid } from "@/lib/format";
import type { ItineraryDay, ItineraryItem, Mood, Slot, StayTier, Trip } from "@/types";
import { fillDay, generateTrip, SLOTS, sortItems, titleFor, toItem, trimToBudget } from "./generate";
import { parseBudget, parseDays, parsePrompt } from "./parse";
import { romanise, voice, type Voice } from "./voice";

const touch = (t: Trip): Trip => ({ ...t, updatedAt: new Date().toISOString() });
const usedIds = (t: Trip) => new Set(t.days.flatMap((d) => d.items.map((i) => i.activityId ?? "")));
const retitle = (t: Trip): Trip => {
  const s = [...new Set(t.days.map((d) => d.destination))];
  return {
    ...t,
    destinations: s,
    title: /^\d+ days? in /.test(t.title)
      ? titleFor(
          s.map((x) => destinationBySlug(x)!),
          t.days.length,
        )
      : t.title,
  };
};

const goesHome = (i: ItineraryItem) => i.title.startsWith("Head home");
/** A day is the journey in, the things to do, and the journey home. Only the middle part can be rearranged. */
export const partsOf = (d: ItineraryDay) => ({
  arrive: d.items.filter((i) => i.kind === "transit" && !goesHome(i)),
  things: d.items.filter((i) => i.kind !== "transit"),
  leave: d.items.filter((i) => i.kind === "transit" && goesHome(i)),
});
const withThings = (d: ItineraryDay, things: ItineraryItem[]): ItineraryDay => {
  const p = partsOf(d);
  return { ...d, items: [...p.arrive, ...things, ...p.leave] };
};
const editDay = (t: Trip, dayId: string, fn: (d: ItineraryDay) => ItineraryDay): Trip =>
  touch({ ...t, days: t.days.map((d) => (d.id === dayId ? fn(d) : d)) });

/** After a move, nudge the item's time of day so the list still runs from morning to night. */
function settle(items: ItineraryItem[], id: string): ItineraryItem[] {
  const i = items.findIndex((x) => x.id === id);
  if (i < 0) return items;
  const lo = i ? SLOTS.indexOf(items[i - 1].slot) : 0,
    hi = i < items.length - 1 ? SLOTS.indexOf(items[i + 1].slot) : SLOTS.length - 1;
  const slot = SLOTS[Math.min(Math.max(SLOTS.indexOf(items[i].slot), lo), Math.max(lo, hi))];
  return slot === items[i].slot ? items : items.map((x, k) => (k === i ? { ...x, slot } : x));
}

/* Pure edits used by both the itinerary editor and the chat. */
export const editTrip = {
  addDay(t: Trip, slug = t.days.at(-1)?.destination ?? t.destinations[0]): Trip {
    const d = destinationBySlug(slug)!,
      at = Math.max(0, t.days.length - 1),
      day = { id: uid("day"), destination: slug, title: "An extra day, well spent", items: fillDay(d, [], usedIds(t)) };
    return touch(retitle({ ...t, days: [...t.days.slice(0, at), day, ...t.days.slice(at)] }));
  },
  removeDay: (t: Trip, id: string): Trip =>
    t.days.length <= 1 ? t : touch(retitle({ ...t, days: t.days.filter((d) => d.id !== id) })),
  removeItem: (t: Trip, dayId: string, itemId: string): Trip =>
    editDay(t, dayId, (d) => ({ ...d, items: d.items.filter((i) => i.id !== itemId) })),
  addItem(t: Trip, dayId: string, activityId: string): Trip {
    return editDay(t, dayId, (d) => {
      const a = destinationBySlug(d.destination)!.activities.find((x) => x.id === activityId)!;
      return withThings(d, sortItems([...partsOf(d).things, toItem(a)]));
    });
  },
  addCustom: (
    t: Trip,
    dayId: string,
    v: { title: string; slot: Slot; cost: number; hours: number; note?: string; kind?: ItineraryItem["kind"] },
  ): Trip =>
    editDay(t, dayId, (d) =>
      withThings(
        d,
        sortItems([
          ...partsOf(d).things,
          {
            id: uid("it"),
            kind: v.kind ?? "chill",
            note: v.note ?? "Added by you",
            title: v.title,
            slot: v.slot,
            cost: v.cost,
            hours: v.hours,
          },
        ]),
      ),
    ),
  /**
   * Write back a day's order after a drag. The dragged item may have come from another day,
   * in which case it is removed there in the same step.
   */
  placeThings(t: Trip, dayId: string, ids: string[], movedId: string): Trip {
    if (!ids.includes(movedId)) return t;
    const bank = new Map(t.days.flatMap((d) => d.items.map((i) => [i.id, i] as const)));
    return touch({
      ...t,
      days: t.days.map((d) =>
        d.id === dayId
          ? withThings(
              d,
              settle(
                ids.flatMap((id) => bank.get(id) ?? []),
                movedId,
              ),
            )
          : d.items.some((i) => i.id === movedId)
            ? { ...d, items: d.items.filter((i) => i.id !== movedId) }
            : d,
      ),
    });
  },
  /** Move an activity earlier or later. At the edge of a day it crosses into the neighbouring day. */
  moveItem(t: Trip, dayId: string, itemId: string, dir: -1 | 1): Trip {
    const di = t.days.findIndex((d) => d.id === dayId),
      things = [...partsOf(t.days[di]).things],
      i = things.findIndex((x) => x.id === itemId),
      it = things[i],
      j = i + dir;
    if (j >= 0 && j < things.length) {
      things.splice(i, 1);
      things.splice(j, 0, it);
      return editTrip.placeThings(
        t,
        dayId,
        things.map((x) => x.id),
        itemId,
      );
    }
    const next = t.days[di + dir];
    return next ? editTrip.moveToDay(t, dayId, itemId, next.id, dir === 1 ? "start" : "end") : t;
  },
  moveToDay(t: Trip, dayId: string, itemId: string, toId: string, at: "start" | "end" | "fit" = "fit"): Trip {
    const it = t.days.find((d) => d.id === dayId)?.items.find((x) => x.id === itemId);
    if (!it || dayId === toId) return t;
    const there = partsOf(t.days.find((d) => d.id === toId)!).things,
      order = at === "start" ? [it, ...there] : at === "end" ? [...there, it] : sortItems([...there, it]);
    return editTrip.placeThings(
      t,
      toId,
      order.map((x) => x.id),
      itemId,
    );
  },
  renameDay: (t: Trip, dayId: string, title: string): Trip => editDay(t, dayId, (d) => ({ ...d, title })),
  /** Change the starting city and rewrite the journeys at both ends. */
  setFrom(t: Trip, from: string): Trip {
    const n = t.days.length - 1,
      city = cityById(from).name;
    return touch({
      ...t,
      from,
      days: t.days.map((d, k) => ({
        ...d,
        items: d.items.map((i) => {
          if (i.kind !== "transit" || !((k === 0 && !goesHome(i)) || (k === n && goesHome(i)))) return i;
          const l = legTo(from, d.destination),
            name = destinationBySlug(d.destination)!.name;
          return {
            ...i,
            title: goesHome(i) ? `Head home to ${city}` : `${city} to ${name}`,
            hours: l.hours,
            note: `${l.mode}, about ${l.km} km`,
          };
        }),
      })),
    });
  },
  setBudget: (t: Trip, budget?: number): Trip => touch({ ...t, budget }),
  setTier: (t: Trip, tier: StayTier): Trip => touch({ ...t, tier }),
  setTravellers: (t: Trip, travellers: number): Trip =>
    touch({ ...t, travellers: Math.min(20, Math.max(1, travellers)) }),
  replaceDestination(t: Trip, from: string, to: string): Trip {
    const stops = t.destinations.map((s) => (s === from ? to : s)).filter((s, i, a) => a.indexOf(s) === i);
    const g = generateTrip({
      destinations: stops,
      days: Math.max(t.days.length, stops.length),
      from: t.from,
      travellers: t.travellers,
      type: t.type,
      tier: t.tier,
      startDate: t.startDate,
      id: t.id,
    });
    return { ...g, budget: t.budget, notes: t.notes, status: t.status, createdAt: t.createdAt };
  },
  fitBudget(t: Trip): Trip {
    for (const tier of ["mid", "budget"] as const) {
      if (tier === "mid" && t.tier !== "comfort") continue;
      const x = { ...t, tier };
      if ((computeBudget(x).left ?? 0) >= 0) return touch(x);
    }
    return touch(trimToBudget({ ...t, tier: "budget" }));
  },
};

const DOWN: Record<StayTier, StayTier> = { comfort: "mid", mid: "budget", budget: "budget" },
  UP: Record<StayTier, StayTier> = { budget: "mid", mid: "comfort", comfort: "comfort" };

/** Try to read a chat message as a change to the current trip. Returns null when it is a new request. */
export function applyChatEdit(
  t: Trip,
  raw: string,
  say: Voice = voice("English"),
): { trip: Trip; reply: string } | null {
  const s = romanise(raw).toLowerCase(),
    p = parsePrompt(raw),
    before = computeBudget(t).total,
    name = (slug: string) => say.place(slug, destinationBySlug(slug)!.name);
  const delta = (x: Trip) => say.delta(computeBudget(x).total - before);

  // "Remove day 2", "drop the kayaking", "day 2 hatao"
  const rm =
    s.match(/(?:remove|delete|drop|hatao|skip)\s+(?:the\s+)?(?:day\s*(\d+)|(.+))/) ??
    s.match(/(?:day|din)\s*(\d+)\s*(?:hatao|remove)/) ??
    s.match(/()(.+?)\s+hatao/);
  if (rm?.[1]) {
    const d = t.days[Number(rm[1]) - 1];
    if (!d || t.days.length < 2) return { trip: t, reply: say.noDay(rm[1], t.days.length) };
    const x = editTrip.removeDay(t, d.id);
    return { trip: x, reply: say.dayGone(rm[1], x.days.length, delta(x)) };
  }
  if (rm?.[2]) {
    const words = rm[2]
      .replace(/[^a-z\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3);
    for (const d of t.days)
      for (const it of d.items)
        if (words.some((w) => it.title.toLowerCase().includes(w))) {
          const x = editTrip.removeItem(t, d.id, it.id);
          return { trip: x, reply: say.itemGone(it.title, delta(x)) };
        }
    return { trip: t, reply: say.noItem };
  }
  if (
    /(add|extra|one more|aur ek|ek aur)\b.*\b(day|din)\b|\b(ek|one|1) (day|din) (aur|more|extra|add)\b|\bextend\b/.test(
      s,
    )
  ) {
    const x = editTrip.addDay(t, p.destinations[0]);
    return { trip: x, reply: say.dayAdded(x.days.length, delta(x)) };
  }

  if (/(take|knock) a day off|one (day )?less|day less|ek din kam/.test(s)) {
    if (t.days.length < 2) return { trip: t, reply: say.noDay("2", t.days.length) };
    const x = editTrip.removeDay(t, t.days[Math.max(0, t.days.length - 2)].id);
    return { trip: x, reply: say.nowDays(x.days.length, delta(x)) };
  }

  // "Swap Kasol for Rishikesh", "include Gokarna too"
  if (/(swap|replace|change|switch|instead|badal)/.test(s) && p.destinations.length) {
    const to = p.destinations.at(-1)!,
      from = p.destinations.length > 1 ? p.destinations[0] : t.destinations.at(-1)!;
    if (to === from) return { trip: t, reply: say.already(name(to)) };
    const x = editTrip.replaceDestination(t, from, to);
    return { trip: x, reply: say.swapped(name(from), name(to), delta(x)) };
  }
  if (/(add|include|also|phir|then)/.test(s) && p.destinations.length && !t.destinations.includes(p.destinations[0])) {
    const g = generateTrip({
        destinations: [...t.destinations, p.destinations[0]],
        days: t.days.length + 2,
        from: t.from,
        travellers: t.travellers,
        type: t.type,
        tier: t.tier,
        startDate: t.startDate,
        id: t.id,
      }),
      x = { ...g, budget: t.budget, notes: t.notes };
    return { trip: x, reply: say.stopAdded(name(p.destinations[0]), delta(x)) };
  }

  // "Make it ₹12,000", "5 days", "cheaper", "nicer", "slower", "more food"
  const b = parseBudget(s);
  if (b && !p.destinations.length) {
    const x = editTrip.fitBudget(editTrip.setBudget(t, b)),
      left = computeBudget(x).left ?? 0;
    return { trip: x, reply: left >= 0 ? say.fits(b, left) : say.tight(b, -left) };
  }
  const dn = parseDays(s);
  if (dn && !p.destinations.length && dn !== t.days.length) {
    let x = t;
    while (x.days.length < dn) x = editTrip.addDay(x);
    while (x.days.length > dn) x = editTrip.removeDay(x, x.days[x.days.length - 2].id);
    return { trip: x, reply: say.nowDays(dn, delta(x)) };
  }
  if (/cheap|sasta|save money|budget friendly|less expensive|kam paise/.test(s)) {
    const x = editTrip.setTier(t, DOWN[t.tier]);
    return { trip: x, reply: t.tier === "budget" ? say.cheapest : say.cheaper(delta(x)) };
  }
  if (/luxur|fancy|nicer|comfort|upgrade|splurge/.test(s)) {
    const x = editTrip.setTier(t, UP[t.tier]);
    return { trip: x, reply: t.tier === "comfort" ? say.nicest : say.nicer(delta(x)) };
  }
  if (/less packed|slow(er)?|relax|free time|too much|chill/.test(s)) {
    const x = { ...t, days: t.days.map((d) => (d.items.length > 2 ? { ...d, items: d.items.slice(0, -1) } : d)) };
    return { trip: touch(x), reply: say.looser(delta(x)) };
  }
  if (/more\b|zyada/.test(s) && p.moods?.length) {
    const used = usedIds(t);
    let n = 0;
    const x = {
      ...t,
      days: t.days.map((d) => {
        if (n >= 2 || d.items.length > 3) return d;
        const [a] = fillDay(destinationBySlug(d.destination)!, p.moods as Mood[], used, undefined, 1);
        if (!a) return d;
        n++;
        return { ...d, items: sortItems([...d.items, a]) };
      }),
    };
    return { trip: touch(x), reply: n ? say.more(n, delta(x)) : say.noMore };
  }
  return null;
}
