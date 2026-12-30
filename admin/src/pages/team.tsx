import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ROLES, useSession } from "../data/session";
import type { Role, Staff } from "../data/types";
import { shortDate } from "../ui/format";
import { Button, Dialog, Head, Leaf, Load, useAct } from "../ui/parts";
import { A } from "../ui/router";

function Colleague({ who }: { who: Staff }) {
  const { me, source } = useSession(),
    act = useAct(),
    [leaving, setLeaving] = useState(false),
    [busy, setBusy] = useState(false),
    myself = who.uid === me.uid;
  return (
    <li className="grid items-center gap-x-6 gap-y-3 py-4 md:grid-cols-[minmax(0,1fr)_13rem_11rem]">
      <div>
        <b className="text-lg text-teal">{who.name}</b>
        <span className="block text-ink-soft">
          {who.email}, since {shortDate(who.since)}
        </span>
      </div>
      {myself ? (
        <p className="font-semibold">{ROLES[who.role].name}</p>
      ) : (
        <select
          className="field"
          aria-label={`Role of ${who.name}`}
          value={who.role}
          disabled={busy}
          onChange={async (e) => {
            const role = e.target.value as Role;
            setBusy(true);
            await act(() => source.setRole(who, role), `${who.name} is now: ${ROLES[role].name}.`);
            setBusy(false);
          }}
        >
          {Object.entries(ROLES).map(([key, r]) => (
            <option key={key} value={key}>
              {r.name}
            </option>
          ))}
        </select>
      )}
      {myself ? (
        <p className="text-sm text-ink-soft">You can&rsquo;t change your own role, so there is always an owner.</p>
      ) : (
        <Button
          look="ghost"
          className="-ml-4 justify-self-start text-teal md:ml-0 md:justify-self-end"
          onClick={() => setLeaving(true)}
        >
          Take off the team
        </Button>
      )}
      <Dialog open={leaving} close={() => setLeaving(false)} title={`Take ${who.name} off the team?`}>
        <p className="mb-5">The panel closes for them at once. What they did stays in the history.</p>
        <div className="flex flex-wrap gap-3">
          <Button
            busy={busy}
            onClick={async () => {
              setBusy(true);
              const done = await act(() => source.removeStaff(who.uid), `${who.name} is off the team.`);
              setBusy(false);
              if (done) setLeaving(false);
            }}
          >
            Take them off
          </Button>
          <Button look="ghost" onClick={() => setLeaving(false)}>
            Never mind
          </Button>
        </div>
      </Dialog>
    </li>
  );
}

export function Team() {
  const { source } = useSession(),
    team = useQuery({ queryKey: ["records", "staff"], queryFn: () => source.staff() });
  return (
    <>
      <Head
        title="Team"
        lead="Who can open this panel, and how much of it. Give people the smallest role that lets them do their job."
      />
      <div className="grid gap-6">
        <Leaf title="On the team">
          <Load from={team}>
            {(list) => (
              <ul className="rows">
                {list.map((who) => (
                  <Colleague key={who.uid} who={who} />
                ))}
              </ul>
            )}
          </Load>
          <p className="mt-4 border-t border-dashed border-line pt-4">
            To add someone, ask them to make an Avara account with Google. Then{" "}
            <A href="/people" className="link font-bold text-teal">
              find them under People
            </A>{" "}
            and add them there.
          </p>
        </Leaf>
        <Leaf title="What each role can do">
          <dl className="rows">
            {Object.values(ROLES).map((r) => (
              <div key={r.name} className="grid gap-x-6 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-bold text-teal">{r.name}</dt>
                <dd>{r.can}</dd>
              </div>
            ))}
          </dl>
        </Leaf>
      </div>
    </>
  );
}
