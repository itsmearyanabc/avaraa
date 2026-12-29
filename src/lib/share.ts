import { z } from "zod";
import { cities } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { asset } from "@/lib/site";
import type { ItineraryItem, Trip } from "@/types";
import { uid } from "./format";

/*
 * Trip links work without a server. The plan is compressed into the part of the address after "#",
 * which browsers keep to themselves and never send over the network.
 * Notes, the packing list and the budget limit are left out on purpose.
 */
const LIMIT = 200_000;
const base64url = (b: Uint8Array) =>
  btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const fromBase64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, through: CompressionStream | DecompressionStream) {
  const reader = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(through as ReadableWritablePair<Uint8Array, Uint8Array>)
    .getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > LIMIT) {
      await reader.cancel();
      throw new Error("Trip link is too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const text = (max: number) => z.string().max(max);
const itemSchema = z.object({
  a: text(60).optional(),
  t: text(120),
  k: z.enum(["water", "nature", "culture", "food", "adventure", "chill", "nightlife", "transit", "stay"]),
  s: z.enum(["morning", "afternoon", "evening", "night"]),
  h: z.number().min(0).max(72),
  c: z.number().min(0).max(1_000_000),
  n: text(200),
});
const known = z.string().refine((s) => !!destinationBySlug(s), "Unknown place");
/** Links come from outside, so nothing in one is trusted until it has passed this. */
const tripSchema = z.object({
  v: z.literal(1),
  title: text(100),
  from: z.string().refine((c) => cities.some((x) => x.id === c)),
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  people: z.number().int().min(1).max(20),
  type: z.enum(["solo", "couple", "friends", "family", "group", "agency", "surprise"]),
  tier: z.enum(["budget", "mid", "comfort"]),
  days: z
    .array(z.object({ d: known, t: text(100), i: z.array(itemSchema).max(20) }))
    .min(1)
    .max(31),
});

export async function packTrip(t: Trip): Promise<string> {
  const slim: z.infer<typeof tripSchema> = {
    v: 1,
    title: t.title,
    from: t.from,
    start: t.startDate,
    people: t.travellers,
    type: t.type,
    tier: t.tier,
    days: t.days.map((d) => ({
      d: d.destination,
      t: d.title,
      i: d.items.map((i) => ({ a: i.activityId, t: i.title, k: i.kind, s: i.slot, h: i.hours, c: i.cost, n: i.note })),
    })),
  };
  return base64url(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
}

/** Read a trip link. Resolves to null for anything damaged, oversized or unexpected. */
export async function unpackTrip(code: string): Promise<Trip | null> {
  try {
    if (!code || code.length > 24_000) return null;
    const raw = JSON.parse(
      new TextDecoder().decode(await pipe(fromBase64url(code), new DecompressionStream("deflate-raw"))),
    );
    const t = tripSchema.parse(raw),
      now = new Date().toISOString();
    return {
      id: uid("trip"),
      title: t.title,
      from: t.from,
      destinations: [...new Set(t.days.map((d) => d.d))],
      startDate: t.start,
      travellers: t.people,
      type: t.type,
      tier: t.tier,
      days: t.days.map((d) => ({
        id: uid("day"),
        destination: d.d,
        title: d.t,
        items: d.i.map((i): ItineraryItem => ({
          id: uid("it"),
          activityId: i.a,
          title: i.t,
          kind: i.k,
          slot: i.s,
          hours: i.h,
          cost: i.c,
          note: i.n,
          coords: destinationBySlug(d.d)!.activities.find((x) => x.id === i.a)?.coords,
        })),
      })),
      notes: [],
      packed: [],
      status: "saved",
      shared: true,
      fromLink: true,
      provenance: "demo",
      createdAt: now,
      updatedAt: now,
    };
  } catch {
    return null;
  }
}
export const shareUrl = (code: string) => `${window.location.origin}${asset("/trips/shared")}#${code}`;
