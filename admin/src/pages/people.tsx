import { useInfiniteQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "../data/session";
import type { PeopleShow, Person } from "../data/types";
import { ago, shortDate } from "../ui/format";
import { Button, Choices, Field, Head, Leaf, Load, Tag } from "../ui/parts";
import { A, useSearch } from "../ui/router";

const SHOW: { key: PeopleShow; name: string; none: string }[] = [
  { key: "newest", name: "Newest", none: "Nobody has made an account yet." },
  { key: "recent", name: "Here lately", none: "Nobody has come by yet." },
  { key: "quiet", name: "Quiet for 30 days", none: "Nobody has gone quiet. Good." },
  { key: "paused", name: "Paused", none: "No account is paused." },
];

function List({ people }: { people: Person[] }) {
  return (
    <table className="grid-table">
      <thead>
        <tr>
          <th scope="col">Person</th>
          <th scope="col" className="hidden sm:table-cell">
            Joined
          </th>
          <th scope="col" className="text-right">
            Last here
          </th>
        </tr>
      </thead>
      <tbody>
        {people.map((p) => (
          <tr key={p.uid}>
            <td className="max-w-0 min-w-44 sm:max-w-xs">
              <A href={`/people/${p.uid}`} className="link font-bold text-teal">
                {p.name || "No name given"}
              </A>
              {p.paused && (
                <span className="ml-2">
                  <Tag tone="warn">Paused</Tag>
                </span>
              )}
              <span className="block truncate text-[0.9375rem] text-ink-soft">{p.email}</span>
            </td>
            <td className="num hidden whitespace-nowrap sm:table-cell">{shortDate(p.joined)}</td>
            <td className="text-right whitespace-nowrap">{p.seen ? ago(p.seen) : "Never"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function People() {
  const { source } = useSession(),
    asked = useSearch().get("show"),
    show = SHOW.find((s) => s.key === asked) ?? SHOW[0],
    [typed, setTyped] = useState(""),
    [search, setSearch] = useState("");
  // One question to the database per pause in typing, not one per letter.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 250);
    return () => clearTimeout(timer);
  }, [typed]);
  const found = useInfiniteQuery({
    queryKey: ["records", "people", show.key, search],
    queryFn: ({ pageParam }) => source.people(show.key, search, pageParam),
    initialPageParam: undefined as unknown,
    getNextPageParam: (last) => last.next,
  });
  const all = { ...found, data: found.data?.pages.flatMap((p) => p.items) };
  return (
    <>
      <Head
        title="People"
        lead="Everyone with an account. Open a person to see when they came by and what they planned."
      />
      <Leaf aria-label="People">
        <div className="mb-6 grid gap-5">
          <Field label="Find someone" hint="Type the start of a name or an email address." className="max-w-md">
            {(props) => (
              <span className="relative block">
                <Search aria-hidden className="absolute top-3.5 left-3.5 size-5 text-ink-soft" />
                <input
                  {...props}
                  type="search"
                  className="field pl-11!"
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                />
              </span>
            )}
          </Field>
          {!search && <Choices name="Which people" options={SHOW} value={show.key} />}
        </div>
        <Load
          from={all}
          lines={7}
          empty={{
            when: (people) => !people.length,
            say: search ? `Nobody's name or email starts with \u201c${search}\u201d.` : show.none,
          }}
        >
          {(people) => <List people={people} />}
        </Load>
        {found.hasNextPage && !search && (
          <Button look="paper" className="mt-6" onClick={() => found.fetchNextPage()} busy={found.isFetchingNextPage}>
            Show more people
          </Button>
        )}
      </Leaf>
    </>
  );
}
