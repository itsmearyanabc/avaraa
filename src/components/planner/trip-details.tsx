"use client";
import { cities } from "@/data/cities";
import { destinations } from "@/data/destinations";
import { moods } from "@/data/moods";
import { Choices, CitySelect, Field, Stepper } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { isoDay, money } from "@/lib/format";
import { cityById } from "@/data/cities";
import type { Mood, TripType } from "@/types";

export interface Details {
  from?: string;
  to?: string;
  budget?: number;
  start?: string;
  days?: number;
  people?: number;
  type?: TripType;
  moods?: Mood[];
}
export const TRIP_TYPES: { id: TripType; label: string }[] = [
  { id: "solo", label: "Solo" },
  { id: "couple", label: "Couple" },
  { id: "friends", label: "Friends" },
  { id: "family", label: "Family" },
  { id: "group", label: "Organised group" },
];

/** Short slips that summarise what has been filled in. */
export function summarise(d: Details) {
  const out: { key: keyof Details; label: string }[] = [];
  if (d.from) out.push({ key: "from", label: `From ${cityById(d.from).name}` });
  if (d.to) out.push({ key: "to", label: `To ${destinations.find((x) => x.slug === d.to)?.name}` });
  if (d.days) out.push({ key: "days", label: `${d.days} days` });
  if (d.start)
    out.push({
      key: "start",
      label: new Date(`${d.start}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
  if (d.budget) out.push({ key: "budget", label: money(d.budget) });
  if (d.people) out.push({ key: "people", label: d.people === 1 ? "Just me" : `${d.people} people` });
  if (d.type) out.push({ key: "type", label: TRIP_TYPES.find((t) => t.id === d.type)?.label ?? d.type });
  if (d.moods?.length)
    out.push({ key: "moods", label: d.moods.map((m) => moods.find((x) => x.id === m)!.label).join(", ") });
  return out;
}

export function TripDetailsDialog({
  open,
  onClose,
  value,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  value: Details;
  onChange: (d: Details) => void;
}) {
  const set = (p: Partial<Details>) => onChange({ ...value, ...p });
  return (
    <Dialog open={open} onClose={onClose} title="The fine print" side="bottom">
      <p className="-mt-1 mb-5 text-ink-soft">All optional. Fill in what you know and leave the rest to us.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Starting from">
          {(p) => (
            <CitySelect
              {...p}
              cities={cities}
              value={value.from ?? ""}
              onChange={(e) => set({ from: e.target.value || undefined })}
            />
          )}
        </Field>
        <Field label="Going to">
          {(p) => (
            <select
              {...p}
              className="field"
              value={value.to ?? ""}
              onChange={(e) => set({ to: e.target.value || undefined })}
            >
              <option value="">Anywhere good</option>
              {destinations.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Total budget" hint="For everyone, travel included">
          {(p) => (
            <div className="relative">
              <span aria-hidden className="absolute top-1/2 left-3.5 -translate-y-1/2 font-semibold text-ink-soft">
                ₹
              </span>
              <input
                {...p}
                type="number"
                inputMode="numeric"
                min={500}
                step={500}
                className="field num pl-8"
                placeholder="15000"
                value={value.budget ?? ""}
                onChange={(e) => set({ budget: e.target.value ? Number(e.target.value) : undefined })}
              />
            </div>
          )}
        </Field>
        <Field label="Leaving on">
          {(p) => (
            <input
              {...p}
              type="date"
              className="field"
              min={isoDay(new Date())}
              value={value.start ?? ""}
              onChange={(e) => set({ start: e.target.value || undefined })}
            />
          )}
        </Field>
        <Stepper label="Days" value={value.days ?? 3} min={1} max={12} onChange={(days) => set({ days })} />
        <Stepper label="People" value={value.people ?? 1} onChange={(people) => set({ people })} />
        <Choices
          className="sm:col-span-2"
          legend="Who is going"
          options={TRIP_TYPES}
          value={value.type}
          onChange={(type) =>
            set({
              type: value.type === type ? undefined : type,
              people:
                value.type === type
                  ? value.people
                  : ({ solo: 1, couple: 2, friends: 4, family: 4, group: 8 } as Record<string, number>)[type],
            })
          }
        />
        <Choices
          className="sm:col-span-2"
          legend="In the mood for"
          multiple
          options={moods.map((m) => ({ id: m.id, label: m.label }))}
          value={value.moods ?? []}
          onChange={(m) =>
            set({ moods: value.moods?.includes(m) ? value.moods.filter((x) => x !== m) : [...(value.moods ?? []), m] })
          }
        />
      </div>
      <div className="mt-7 flex items-center gap-3">
        <Button onClick={onClose}>Done</Button>
        <Button look="ghost" onClick={() => onChange({})}>
          Clear all
        </Button>
      </div>
    </Dialog>
  );
}

export function toQuery(prompt: string, d: Details) {
  const q = new URLSearchParams();
  if (prompt.trim()) q.set("q", prompt.trim());
  for (const [k, v] of Object.entries(d))
    if (v !== undefined && v !== "") q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  return q.toString();
}
export function fromQuery(q: URLSearchParams): Details {
  const n = (k: string) => (q.get(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : undefined),
    s = (k: string) => q.get(k) ?? undefined;
  return {
    from: s("from"),
    to: destinations.some((d) => d.slug === q.get("to")) ? s("to") : undefined,
    budget: n("budget"),
    start: /^\d{4}-\d\d-\d\d$/.test(q.get("start") ?? "") ? s("start") : undefined,
    days: n("days"),
    people: n("people"),
    type: s("type") as TripType | undefined,
    moods: q
      .get("moods")
      ?.split(",")
      .filter((m) => moods.some((x) => x.id === m)) as Mood[] | undefined,
  };
}
