"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Stepper } from "@/components/ui/form";
import { destinations } from "@/data/destinations";
import { addDays, isoDay, parseDay, plural } from "@/lib/format";
import { pastTrip } from "@/lib/travels";
import { useAvara } from "@/store";

const PLACES = [...destinations].sort((a, b) => a.name.localeCompare(b.name));

function Form({ onDone }: { onDone: () => void }) {
  const upsert = useAvara((s) => s.upsertTrip),
    remove = useAvara((s) => s.deleteTrip),
    toast = useAvara((s) => s.toast),
    from = useAvara((s) => s.prefs.homeCity),
    today = isoDay(new Date());
  const [place, setPlace] = useState(""),
    [start, setStart] = useState(""),
    [days, setDays] = useState(3),
    [people, setPeople] = useState(2),
    [tried, setTried] = useState(false);
  const wrong = {
    place: place ? undefined : "Pick a place",
    start: !start
      ? "Add the day you left"
      : isoDay(addDays(parseDay(start), days - 1)) > today
        ? "That trip isn't over yet. Plan it instead, and it counts by itself afterwards."
        : undefined,
  };
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (wrong.place || wrong.start) return;
        const t = pastTrip({ place, startDate: start, days, travellers: people, from });
        upsert(t);
        toast(`${t.title} added`, { label: "Undo", run: () => remove(t.id) });
        onDone();
      }}
    >
      <Field
        label="Where did you go?"
        hint={`Avara knows ${PLACES.length} places so far.`}
        error={tried ? wrong.place : undefined}
      >
        {(p) => (
          <select {...p} className="field" value={place} onChange={(e) => setPlace(e.target.value)}>
            <option value="">Choose a place</option>
            {PLACES.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="First day" hint="Roughly is fine." error={tried ? wrong.start : undefined}>
        {(p) => (
          <input
            {...p}
            type="date"
            className="field"
            min="1950-01-01"
            max={today}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-6">
        <Stepper label="How long" value={days} max={30} onChange={setDays} unit={(n) => plural(n, "day")} />
        <Stepper label="How many of you" value={people} onChange={setPeople} />
      </div>
      <Button type="submit" className="w-full">
        Add this trip
      </Button>
    </form>
  );
}

/** For trips taken before Avara, so a history doesn't have to start from nothing. */
export const PastTrip = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <Dialog open={open} onClose={onClose} title="Add a past trip">
    <Form onDone={onClose} />
  </Dialog>
);
