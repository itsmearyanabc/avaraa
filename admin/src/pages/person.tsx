import { useQuery } from "@tanstack/react-query";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useState } from "react";
import { addDays, weekOf } from "../data/labels";
import { moodName } from "../data/moods";
import { placeName } from "../data/places";
import { ROLES, useSession } from "../data/session";
import type { Footprint, Person, Role } from "../data/types";
import { ago, clock, cx, dayMonth, longDay, plural, rupees, shortDate } from "../ui/format";
import { Back, Button, Dialog, Facts, Field, Head, Leaf, Load, Reason, Tag, useAct } from "../ui/parts";
import { Lines } from "./history";

/** People can delete their account. The history can't be edited, so nothing in it should still name them. */
const STAYS = "The reason stays in the history for good, so leave their name out.";

/** Twelve weeks at a glance: a filled square is a day they came by. */
function Days({ days, today }: { days: string[]; today: string }) {
  const first = addDays(weekOf(today), -77),
    came = new Set(days),
    recent = days.filter((d) => d >= first).length;
  return (
    <div>
      <div className="w-fit">
        <div
          role="img"
          aria-label={`Came by on ${plural(recent, "day")} in the last twelve weeks`}
          className="grid grid-flow-col grid-rows-7 gap-[3px]"
        >
          {Array.from({ length: 84 }, (_, i) => {
            const day = addDays(first, i);
            return (
              <i
                key={day}
                title={day > today ? undefined : `${longDay(day)}${came.has(day) ? ": came by" : ""}`}
                className={cx(
                  "block size-4 rounded-[3px] sm:size-5",
                  day > today ? "invisible" : came.has(day) ? "bg-mark" : "bg-sand",
                )}
              />
            );
          })}
        </div>
        <p aria-hidden className="mt-2 flex justify-between text-sm text-ink-soft">
          <span>{dayMonth(first)}</span>
          <span>Today</span>
        </p>
      </div>
      <p className="mt-3">
        <b>{plural(recent, "day")}</b> in the last twelve weeks, {plural(days.length, "day")} in all.
      </p>
    </div>
  );
}

const STEPS = [
  ["join", "Made an account"],
  ["save", "Saved a first place"],
  ["plan", "Saved a first plan"],
  ["went", "Went on a first trip"],
] as const;

function Outline({ trips }: { trips: Footprint["trips"] }) {
  return (
    <ul className="rows">
      {trips.map((t) => (
        <li key={t.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
          <span>
            <b>{t.places.map(placeName).join(" and ")}</b>
            <span className="block text-[0.9375rem] text-ink-soft">
              {plural(t.nights, "night")}, {plural(t.people, "person", "people")}
              {t.people > 1 && ` (${t.with.toLowerCase()})`}
            </span>
          </span>
          <span className="flex items-center gap-3 text-[0.9375rem]">
            {t.start ? `From ${longDay(t.start)}` : "No date yet"}
            {t.happened && <Tag tone="good">Went</Tag>}
          </span>
        </li>
      ))}
    </ul>
  );
}

const NOT_COUNTED =
  "They haven\u2019t agreed to being counted, so nothing about their visits or plans is written down.";

/** What they keep in Avara, in full. Closed by default, because it is private and usually none of our business. */
function Closed({ uid }: { uid: string }) {
  const { source } = useSession(),
    act = useAct(),
    until = useQuery({ queryKey: ["records", "open", uid], queryFn: () => source.openUntil(uid), staleTime: 0 }),
    kept = useQuery({
      queryKey: ["records", "kept", uid],
      queryFn: () => source.kept(uid),
      enabled: !!until.data,
      staleTime: 0,
      gcTime: 0,
    }),
    Lock = until.data ? LockKeyholeOpen : LockKeyhole;
  return (
    <Leaf
      title="Trips and saved places in full"
      mark={<Lock aria-hidden className="size-5 shrink-0" />}
      note={
        until.data
          ? `Open for you until ${clock(until.data)}. After that it closes by itself.`
          : "Every day, every note, everything they saved. Closed, because it is theirs. Open it when they have asked for help."
      }
    >
      <Load from={until} lines={2}>
        {(open) =>
          open ? (
            <Load
              from={kept}
              empty={{ when: (k) => !k.trips.length && !k.saved.length, say: "They haven\u2019t kept anything yet." }}
            >
              {(k) => (
                <>
                  <ul className="rows">
                    {k.trips.map((t) => (
                      <li key={t.id} className="py-4 first:pt-0">
                        <h3 className="font-bold text-teal">{t.title}</h3>
                        <ol className="mt-1 grid gap-1">
                          {t.days.map((d, i) => (
                            <li key={i}>
                              <b>{d.title}:</b> {d.items.join(", ")}
                            </li>
                          ))}
                        </ol>
                        {t.notes.map((n, i) => (
                          <p key={i} className="mt-2 border-l-3 border-sun pl-3 text-ink-soft">
                            {n}
                          </p>
                        ))}
                      </li>
                    ))}
                  </ul>
                  <h3 className="mt-2 font-bold text-teal">Saved places</h3>
                  <p>{k.saved.length ? k.saved.map((s) => s.title).join(", ") : "None."}</p>
                </>
              )}
            </Load>
          ) : (
            <Reason
              label="Why do you need to see them?"
              hint={`At least ten characters. They stay open for you for one hour. ${STAYS}`}
              action="Open for one hour"
              look="paper"
              run={(why) => act(() => source.open(uid, why), "Open for one hour. Written in the history.")}
            />
          )
        }
      </Load>
    </Leaf>
  );
}

function Actions({ person }: { person: Person }) {
  const { source, me } = useSession(),
    act = useAct(),
    [asking, setAsking] = useState(false),
    [role, setRole] = useState<Role>("support"),
    myself = person.uid === me.uid;
  if (myself)
    return <p className="mt-5 text-ink-soft">This is you. Someone else on the team has to make changes here.</p>;
  return (
    <div className="mt-6 grid gap-5 border-t border-dashed border-line pt-5">
      <div>
        <Button look="paper" onClick={() => setAsking(true)}>
          {person.paused ? "Lift the pause" : "Pause this account"}
        </Button>
        <p className="mt-2.5 text-sm text-ink-soft">
          {person.paused
            ? "They can read their trips but can\u2019t save anything new."
            : "A paused person can still read their trips, but can\u2019t save anything new."}
        </p>
      </div>
      {me.role === "owner" && (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => source.setRole(person, role), `${person.name} is on the team now: ${ROLES[role].name}.`);
          }}
        >
          <Field label="Add them to the team as" hint={ROLES[role].can}>
            {(props) => (
              <select {...props} className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {Object.entries(ROLES).map(([key, r]) => (
                  <option key={key} value={key}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Button type="submit" look="paper" className="justify-self-start">
            Add to the team
          </Button>
        </form>
      )}
      <Dialog
        open={asking}
        close={() => setAsking(false)}
        title={person.paused ? `Lift the pause for ${person.name}?` : `Pause ${person.name}?`}
      >
        <Reason
          label="Why?"
          hint={`At least ten characters. ${STAYS}`}
          action={person.paused ? "Lift the pause" : "Pause the account"}
          cancel={() => setAsking(false)}
          run={async (why) => {
            const done = await act(
              () => source.pausePerson(person.uid, !person.paused, why),
              person.paused ? "The pause is lifted. Written in the history." : "Paused. Written in the history.",
            );
            if (done) setAsking(false);
            return done;
          }}
        />
      </Dialog>
    </div>
  );
}

export function PersonPage({ uid }: { uid: string }) {
  const { source, today } = useSession(),
    person = useQuery({ queryKey: ["records", "person", uid], queryFn: () => source.person(uid) }),
    footprint = useQuery({
      queryKey: ["records", "footprint", uid],
      queryFn: () => source.footprint(uid),
      enabled: !!person.data,
    }),
    history = useQuery({ queryKey: ["records", "history", uid], queryFn: () => source.history(uid) }),
    p = person.data;
  if (p === null)
    return (
      <>
        <Back href="/people">All people</Back>
        <Head title="Nobody here" lead="This account doesn't exist, or the person has deleted it." />
      </>
    );
  return (
    <>
      <Back href="/people">All people</Back>
      <Head title={p?.name || "Person"} />
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Leaf title="About them">
          <Load from={person} lines={6}>
            {(found) =>
              found && (
                <>
                  <Facts
                    items={[
                      ["Email", found.email],
                      ["Account", found.paused ? <Tag tone="warn">Paused</Tag> : <Tag tone="good">Active</Tag>],
                      ["Joined", shortDate(found.joined)],
                      ["Last here", found.seen ? ago(found.seen) : "Never"],
                      ["Starts from", found.likes?.city || "Not said"],
                      ["Likes", found.likes?.moods.map(moodName).join(", ") || "Not said"],
                      ["Budget for a trip", found.likes?.budget ? rupees(found.likes.budget) : "Not said"],
                      ["Language", found.likes?.language || "Not said"],
                      ["Agreed to the terms", found.terms ? `Edition ${found.terms}` : "Not known"],
                      ["Lets us count visits", found.counted ? "Yes" : "No"],
                    ]}
                  />
                  <Actions person={found} />
                </>
              )
            }
          </Load>
        </Leaf>
        <div className="grid min-w-0 gap-6">
          <Leaf title="When they came by">
            <Load from={footprint} lines={5}>
              {(f) =>
                p?.counted ? (
                  <div className="flex flex-wrap gap-8">
                    <Days days={f.days} today={today} />
                    <div className="min-w-60 flex-1">
                      <Facts
                        items={STEPS.map(([key, name]) => [name, f.steps[key] ? longDay(f.steps[key]) : "Not yet"])}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-ink-soft">{NOT_COUNTED}</p>
                )
              }
            </Load>
          </Leaf>
          <Leaf title="Plans in outline" note="Where, when and how many. Not what they wrote in them.">
            <Load
              from={footprint}
              empty={{ when: (f) => !f.trips.length, say: p?.counted ? "No plans yet." : NOT_COUNTED }}
            >
              {(f) => <Outline trips={f.trips} />}
            </Load>
          </Leaf>
          <Closed uid={uid} />
          <Leaf title="What the team did here">
            <Load
              from={history}
              empty={{ when: (h) => !h.items.length, say: "Nothing. Nobody on the team has touched this account." }}
            >
              {(h) => <Lines entries={h.items} here />}
            </Load>
          </Leaf>
        </div>
      </div>
    </>
  );
}
