import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { dayOf } from "../data/labels";
import { maySee, ROLES, useSession } from "../data/session";
import type { Did, HistoryEntry, Role } from "../data/types";
import { clock, longDay } from "../ui/format";
import { Button, Head, Leaf, Load } from "../ui/parts";
import { A } from "../ui/router";

const DID: Record<Did, string> = {
  "person.pause": "paused",
  "person.restore": "lifted the pause for",
  "person.open": "opened the trips of",
  "business.check": "checked",
  "business.approve": "approved",
  "business.decline": "turned down",
  "business.pause": "paused",
  "report.take": "took on",
  "report.answer": "answered",
  "report.close": "closed",
  "staff.add": "added to the team:",
  "staff.role": "changed the role of",
  "staff.remove": "took off the team:",
};

/** Names of travellers aren't kept in the history, so they are looked up, and gone once the account is gone. */
function PersonName({ uid }: { uid: string }) {
  const { source, me } = useSession(),
    allowed = maySee(me.role, "people"),
    { data, isPending } = useQuery({
      queryKey: ["records", "person", uid],
      queryFn: () => source.person(uid),
      enabled: allowed,
    });
  if (!allowed) return <>a person</>;
  if (isPending) return <>someone</>;
  if (!data) return <>someone who has since left</>;
  return (
    <A href={`/people/${uid}`} className="link font-bold text-teal">
      {data.name || "someone without a name"}
    </A>
  );
}
function About({ entry }: { entry: HistoryEntry }): ReactNode {
  const { me } = useSession(),
    kind = entry.did.split(".")[0];
  if (kind === "person") return <PersonName uid={entry.about} />;
  if (kind === "report")
    return (
      <A href={`/reports/${entry.about}`} className="link font-bold whitespace-nowrap text-teal">
        report {entry.about}
      </A>
    );
  if (kind === "business" && maySee(me.role, "businesses"))
    return (
      <A href={`/businesses/${entry.about}`} className="link font-bold text-teal">
        {entry.aboutName}
      </A>
    );
  return <b>{entry.aboutName}</b>;
}
const why = (e: HistoryEntry) => (e.did === "staff.add" || e.did === "staff.role" ? ROLES[e.why as Role]?.name : e.why);

export function Lines({ entries, here }: { entries: HistoryEntry[]; /** Already on that page. */ here?: boolean }) {
  return (
    <ol className="rows">
      {entries.map((e) => (
        <li key={e.id} className="grid gap-x-6 gap-y-0.5 py-3 first:pt-0 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
          <time dateTime={e.at.toISOString()} className="num text-[0.9375rem] text-ink-soft">
            {here ? `${longDay(dayOf(e.at))}` : clock(e.at)}
          </time>
          <div>
            <b>{e.byName}</b> {DID[e.did]} {here ? "this one" : <About entry={e} />}
            {why(e) && <p className="text-ink-soft">{why(e)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function HistoryPage() {
  const { source } = useSession(),
    found = useInfiniteQuery({
      queryKey: ["records", "history", "all"],
      queryFn: ({ pageParam }) => source.history(undefined, pageParam),
      initialPageParam: undefined as unknown,
      getNextPageParam: (last) => last.next,
    }),
    all = { ...found, data: found.data?.pages.flatMap((p) => p.items) };
  return (
    <>
      <Head
        title="History"
        lead="Every change the team has made, newest first. Lines can be added but never edited or removed, not even by an owner."
      />
      <Load from={all} lines={8} empty={{ when: (list) => !list.length, say: "Nothing has been changed yet." }}>
        {(list) => (
          <div className="grid gap-6">
            {[...Map.groupBy(list, (e) => dayOf(e.at))].map(([day, entries]) => (
              <Leaf key={day} title={longDay(day)}>
                <Lines entries={entries} />
              </Leaf>
            ))}
          </div>
        )}
      </Load>
      {found.hasNextPage && (
        <Button look="paper" className="mt-6" onClick={() => found.fetchNextPage()} busy={found.isFetchingNextPage}>
          Show older lines
        </Button>
      )}
    </>
  );
}
