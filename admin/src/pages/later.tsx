/** Money and Connections: two pages that mostly say, truthfully, what isn't there yet. */
import { CONNECTIONS } from "../data/connections";
import { useSession } from "../data/session";
import { Head, Leaf, Tag } from "../ui/parts";
import { A } from "../ui/router";

const FIRST_NUMBERS: [name: string, means: string][] = [
  ["Booked through Avara", "What travellers paid in total. Most of it belongs to the businesses."],
  ["Kept by Avara", "Our commission and subscriptions. This is the revenue, and the line above isn't."],
  ["Owed to businesses", "Collected, but not sent on yet."],
  ["Refunds", "How many, how much, and why."],
];

export function Money() {
  return (
    <>
      <Head
        title="Money"
        lead="Avara doesn't take payments yet, so there is nothing to add up. This page won't show a zero that looks like a result."
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Leaf title="What will be here">
          <dl className="rows">
            {FIRST_NUMBERS.map(([name, means]) => (
              <div key={name} className="py-3 first:pt-0">
                <dt className="font-bold text-teal">{name}</dt>
                <dd>{means}</dd>
              </div>
            ))}
          </dl>
        </Leaf>
        <Leaf title="What has to happen first">
          <ol className="grid list-decimal gap-3 pl-5 marker:font-bold marker:text-teal">
            <li>Decide who pays: businesses, travellers, or both. The company plan suggests businesses first.</li>
            <li>Choose a licensed payment company that can split one payment between Avara and a business.</li>
            <li>Add a small server. Prices and payments can never be decided in someone&rsquo;s browser.</li>
          </ol>
          <p className="mt-5 border-t border-dashed border-line pt-4 text-ink-soft">
            Until then, watch{" "}
            <A href="/places" className="link font-bold text-teal">
              where plans point
            </A>
            . That is where the money will come from.
          </p>
        </Leaf>
      </div>
    </>
  );
}

export function Connections() {
  const { lookAs } = useSession();
  return (
    <>
      <Head title="Connections" lead="The services around Avara, and what each one still needs." />
      <Leaf aria-label="Connections">
        <ul className="rows">
          {CONNECTIONS.map((c) => {
            const on = c.on && !lookAs;
            return (
              <li
                key={c.name}
                className="grid gap-x-8 gap-y-2 py-5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem]"
              >
                <div>
                  <h2 className="text-lg font-bold text-teal">{c.name}</h2>
                  <p className="text-ink-soft">{c.does}</p>
                </div>
                <p>
                  {c.next && (
                    <>
                      <b>Next: </b>
                      {c.next}
                    </>
                  )}
                  {on && c.href && (
                    <a href={c.href} target="_blank" rel="noreferrer" className="link font-bold text-teal">
                      Open the Firebase console
                    </a>
                  )}
                  {c.on && lookAs && "Not used in the sample version. Nothing you do here leaves this tab."}
                </p>
                <p className="md:text-right">
                  <Tag tone={on ? "good" : "plain"}>{on ? "Connected" : "Not connected"}</Tag>
                </p>
              </li>
            );
          })}
        </ul>
      </Leaf>
    </>
  );
}
