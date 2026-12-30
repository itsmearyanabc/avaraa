import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { businessDue, CHECK_WITHIN_DAYS, countdown } from "../data/deadlines";
import { placeName } from "../data/places";
import { useSession } from "../data/session";
import { CHECKS, type Business, type BusinessStatus, type CheckKey, type CheckState } from "../data/types";
import { ago, cx, shortDate } from "../ui/format";
import { Back, Button, Choices, Dialog, Facts, Field, Head, Leaf, Load, Reason, Tag, useAct } from "../ui/parts";
import { A, useSearch } from "../ui/router";
import { Lines } from "./history";

const SHOW: { key: BusinessStatus; name: string; none: string }[] = [
  { key: "waiting", name: "Waiting", none: "Nobody is waiting. New ones will show up here from the business portal." },
  { key: "approved", name: "Approved", none: "No business has passed all four checks yet." },
  { key: "declined", name: "Turned down", none: "Nobody has been turned down." },
  { key: "paused", name: "Paused", none: "No business is paused." },
];
const passed = (b: Business) => CHECKS.filter((c) => b.checks[c.key].state === "passed").length;

export function Businesses() {
  const { source } = useSession(),
    asked = useSearch().get("show"),
    show = SHOW.find((s) => s.key === asked) ?? SHOW[0],
    list = useQuery({ queryKey: ["records", "businesses", show.key], queryFn: () => source.businesses(show.key) }),
    now = new Date();
  return (
    <>
      <Head
        title="Businesses"
        lead={`Four checks before anyone sees a business on Avara. We tell them the answer within ${CHECK_WITHIN_DAYS} days.`}
      />
      <Leaf aria-label="Businesses">
        <div className="mb-5">
          <Choices name="Which businesses" options={SHOW} value={show.key} />
        </div>
        <Load from={list} empty={{ when: (l) => !l.length, say: show.none }}>
          {(found) => (
            <ul className="rows">
              {found.map((b) => {
                const due = businessDue(b, now);
                return (
                  <li
                    key={b.id}
                    className="grid items-baseline gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_11rem]"
                  >
                    <span>
                      <A href={`/businesses/${b.id}`} className="link text-lg font-bold text-teal">
                        {b.name}
                      </A>
                      <span className="block text-ink-soft">
                        {b.kind}, {placeName(b.place)}
                      </span>
                    </span>
                    <span>{passed(b)} of 4 checks passed</span>
                    <span className="sm:text-right">
                      {due ? (
                        <Tag tone={due.late ? "warn" : "plain"}>Answer {countdown(due, now)}</Tag>
                      ) : (
                        <span className="text-ink-soft">Sent {ago(b.sent)}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Load>
      </Leaf>
    </>
  );
}

const STATE: Record<CheckState, { name: string; tone: "plain" | "good" | "bad" }> = {
  todo: { name: "Not checked yet", tone: "plain" },
  passed: { name: "Passed", tone: "good" },
  problem: { name: "Problem", tone: "bad" },
};

function Check({ business, check }: { business: Business; check: (typeof CHECKS)[number] }) {
  const { source } = useSession(),
    act = useAct(),
    now = business.checks[check.key],
    [note, setNote] = useState(now.note),
    [error, setError] = useState<string>(),
    [busy, setBusy] = useState<CheckState>(),
    locked = business.status === "approved";
  const save = async (key: CheckKey, state: CheckState) => {
    if (state === "problem" && note.trim().length < 5) return setError("Say what the problem is.");
    setError(undefined);
    setBusy(state);
    await act(() => source.check(business.id, key, state, note), `${check.name}: ${STATE[state].name.toLowerCase()}.`);
    setBusy(undefined);
  };
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h3 className="font-bold text-teal">{check.name}</h3>
          <p className="text-[0.9375rem] text-ink-soft">{check.ask}</p>
        </div>
        <Tag tone={STATE[now.state].tone}>{STATE[now.state].name}</Tag>
      </div>
      {locked ? (
        now.note && <p className="mt-2">{now.note}</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field
            label={
              <>
                Note<span className="sr-only"> about {check.name.toLowerCase()}</span>
              </>
            }
            error={error}
          >
            {(props) => (
              <input
                {...props}
                className="field"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            )}
          </Field>
          <div className={cx("flex gap-3", error && "sm:mb-7")}>
            <Button look="paper" busy={busy === "passed"} onClick={() => save(check.key, "passed")}>
              Passed
            </Button>
            <Button look="paper" busy={busy === "problem"} onClick={() => save(check.key, "problem")}>
              Problem
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function Decision({ business: b }: { business: Business }) {
  const { source } = useSession(),
    act = useAct(),
    [asking, setAsking] = useState<"declined" | "paused">(),
    [busy, setBusy] = useState(false),
    left = 4 - passed(b);
  return (
    <>
      <p>
        {b.status === "approved"
          ? "People can see this business. Pause it if something changes."
          : left
            ? `${left} of 4 checks still to pass. The database refuses an approval before that, whoever asks.`
            : "All four checks have passed."}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {b.status !== "approved" && (
          <Button
            look="lime"
            disabled={left > 0}
            busy={busy}
            onClick={async () => {
              setBusy(true);
              await act(() => source.decide(b.id, "approved", ""), `${b.name} is approved.`);
              setBusy(false);
            }}
          >
            Approve
          </Button>
        )}
        {b.status === "approved" && <Button onClick={() => setAsking("paused")}>Pause</Button>}
        {b.status === "waiting" && (
          <Button look="paper" onClick={() => setAsking("declined")}>
            Turn down
          </Button>
        )}
      </div>
      <Dialog
        open={!!asking}
        close={() => setAsking(undefined)}
        title={asking === "paused" ? `Pause ${b.name}?` : `Turn down ${b.name}?`}
      >
        <Reason
          label={asking === "paused" ? "Why?" : "What should they fix before they try again?"}
          action={asking === "paused" ? "Pause them" : "Turn down"}
          cancel={() => setAsking(undefined)}
          run={async (why) => {
            const done = await act(
              () => source.decide(b.id, asking!, why),
              asking === "paused" ? `${b.name} is paused.` : `${b.name} was turned down.`,
            );
            if (done) setAsking(undefined);
            return done;
          }}
        />
      </Dialog>
    </>
  );
}

export function BusinessPage({ id }: { id: string }) {
  const { source } = useSession(),
    found = useQuery({ queryKey: ["records", "business", id], queryFn: () => source.business(id) }),
    history = useQuery({ queryKey: ["records", "history", id], queryFn: () => source.history(id) }),
    b = found.data;
  if (b === null)
    return (
      <>
        <Back href="/businesses">All businesses</Back>
        <Head title="Not here" lead="There is no business at this address." />
      </>
    );
  return (
    <>
      <Back href={b && b.status !== "waiting" ? `/businesses?show=${b.status}` : "/businesses"}>All businesses</Back>
      <Head title={b?.name ?? "Business"} lead={b?.about} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Leaf title="The four checks">
          <Load from={found} lines={8}>
            {(business) =>
              business && (
                <ul className="rows">
                  {CHECKS.map((check) => (
                    <Check key={check.key} business={business} check={check} />
                  ))}
                </ul>
              )
            }
          </Load>
        </Leaf>
        <div className="grid gap-6 lg:order-none">
          <Leaf title="Decision">
            <Load from={found} lines={2}>
              {(business) => business && <Decision business={business} />}
            </Load>
          </Leaf>
          <Leaf title="Who they are">
            <Load from={found}>
              {(business) =>
                business && (
                  <Facts
                    items={[
                      ["Kind", business.kind],
                      ["Where", placeName(business.place)],
                      ["Contact", business.contact.name],
                      ["Email", business.contact.email],
                      ["Phone", business.contact.phone],
                      ["Sent", shortDate(business.sent)],
                    ]}
                  />
                )
              }
            </Load>
          </Leaf>
        </div>
        <Leaf title="What the team did here">
          <Load from={history} empty={{ when: (h) => !h.items.length, say: "Nothing yet." }}>
            {(h) => <Lines entries={h.items} here />}
          </Load>
        </Leaf>
      </div>
    </>
  );
}
