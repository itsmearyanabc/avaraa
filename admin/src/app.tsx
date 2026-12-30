import { useMemo, useState } from "react";
import { dayOf } from "./data/labels";
import { maySee, SessionContext, type PageKey, type Session } from "./data/session";
import { Businesses, BusinessPage } from "./pages/businesses";
import { HistoryPage } from "./pages/history";
import { Connections, Money } from "./pages/later";
import { People } from "./pages/people";
import { PersonPage } from "./pages/person";
import { Places } from "./pages/places";
import { ReportPage, Reports } from "./pages/reports";
import { Team } from "./pages/team";
import { Today } from "./pages/today";
import { Head } from "./ui/parts";
import { A, usePath } from "./ui/router";
import { Shell } from "./ui/shell";

function Page({ session }: { session: Session }) {
  const [, first = "", id] = usePath().split("/"),
    key = (first || "today") as PageKey;
  const pages: Record<PageKey, () => React.ReactNode> = {
    today: () => <Today />,
    people: () => (id ? <PersonPage key={id} uid={decodeURIComponent(id)} /> : <People />),
    places: () => <Places />,
    businesses: () => (id ? <BusinessPage key={id} id={decodeURIComponent(id)} /> : <Businesses />),
    reports: () => (id ? <ReportPage key={id} id={decodeURIComponent(id)} /> : <Reports />),
    money: () => <Money />,
    team: () => <Team />,
    history: () => <HistoryPage />,
    connections: () => <Connections />,
  };
  if (!Object.hasOwn(pages, key))
    return (
      <Head
        title="No such page"
        lead={
          <>
            Nothing lives at this address.{" "}
            <A href="/" className="link font-bold text-teal">
              Go to Today
            </A>
          </>
        }
      />
    );
  if (!maySee(session.me.role, key))
    return <Head title="Not in your role" lead="An owner can give you a role that includes this page." />;
  return pages[key]();
}

export function App({ session }: { session: Omit<Session, "today"> }) {
  const [today] = useState(() => dayOf(new Date())),
    full = useMemo(() => ({ ...session, today }), [session, today]);
  return (
    <SessionContext value={full}>
      <Shell>
        <Page session={full} />
      </Shell>
    </SessionContext>
  );
}
