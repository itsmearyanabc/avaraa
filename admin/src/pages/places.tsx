import { useQuery } from "@tanstack/react-query";
import { addMonths, monthOf } from "../data/labels";
import { placeRows, type PlaceRow } from "../data/metrics";
import { maySee, useSession } from "../data/session";
import { monthYear, number, plural } from "../ui/format";
import { Head, Leaf, Load, Tag } from "../ui/parts";

/** The three busiest places without a single checked business: where to knock on doors next. */
const gaps = (rows: PlaceRow[]) => rows.filter((r) => r.approved === 0 && r.thisMonth + r.lastMonth > 0).slice(0, 3);

export function Places() {
  const { source, today, me } = useSession(),
    withBusinesses = maySee(me.role, "businesses"),
    month = monthOf(today),
    rows = useQuery({
      queryKey: ["numbers", "places", today, withBusinesses],
      queryFn: () => placeRows(source, today, withBusinesses),
    });
  return (
    <>
      <Head title="Places" lead="Where plans point, and whether anyone we have checked is there to meet them." />
      <Load from={rows} lines={10}>
        {(list) => {
          const next = gaps(list),
            top = Math.max(1, ...list.map((r) => r.thisMonth + r.lastMonth));
          return (
            <div className="grid gap-6">
              {withBusinesses && next.length > 0 && (
                <Leaf title="Knock on doors here next">
                  <p className="max-w-2xl text-lg">
                    People are planning trips to{" "}
                    {next.map((r, i) => (
                      <span key={r.slug}>
                        {i > 0 && (i === next.length - 1 ? " and " : ", ")}
                        <b>{r.name}</b> ({plural(r.thisMonth + r.lastMonth, "plan")})
                      </span>
                    ))}
                    , and no business there has passed our checks yet.
                  </p>
                </Leaf>
              )}
              <Leaf
                title="Plans by place"
                note={`Plans saved in ${monthYear(addMonths(month, -1))} and so far in ${monthYear(month)}.`}
              >
                <table className="grid-table">
                  <thead>
                    <tr>
                      <th scope="col">Place</th>
                      <th scope="col" className="hidden w-[38%] md:table-cell">
                        <span className="sr-only">Both months as a bar</span>
                      </th>
                      <th scope="col" className="text-right">
                        {monthYear(addMonths(month, -1))}
                      </th>
                      <th scope="col" className="text-right">
                        {monthYear(month)}
                      </th>
                      {withBusinesses && (
                        <th scope="col" className="hidden text-right sm:table-cell">
                          Checked businesses
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.slug}>
                        <th scope="row" className="text-base! font-bold! text-ink!">
                          {r.name}
                        </th>
                        <td className="hidden align-middle! md:table-cell">
                          <i
                            aria-hidden
                            className="block h-4 rounded-r-[4px] bg-mark"
                            style={{ width: `${((r.thisMonth + r.lastMonth) / top) * 100}%` }}
                          />
                        </td>
                        <td className="num text-right">{number(r.lastMonth)}</td>
                        <td className="num text-right font-semibold">{number(r.thisMonth)}</td>
                        {withBusinesses && (
                          <td className="num hidden text-right sm:table-cell">
                            {r.approved ? number(r.approved) : <Tag>None yet</Tag>}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Leaf>
            </div>
          );
        }}
      </Load>
    </>
  );
}
