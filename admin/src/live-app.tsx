/** The panel on the real database: sign in, check the team list, then open. */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { App } from "./app";
import { connect, type Connection } from "./data/firebase";
import { liveSource, staffMember } from "./data/live";
import type { Session } from "./data/session";
import { NoDatabase, NotOnTheTeam, Opening, SignIn } from "./pages/door";

type State =
  | { at: "opening" }
  | { at: "no-database" }
  | { at: "signed-out"; to: Connection }
  | { at: "stranger"; to: Connection; email: string; uid: string }
  | { at: "in"; session: Omit<Session, "today"> };

export function LiveApp() {
  const [state, setState] = useState<State>({ at: "opening" }),
    client = useQueryClient();
  useEffect(() => {
    let stop = () => {},
      gone = false;
    connect().then(
      (to) => {
        if (gone) return;
        stop = to.watch(async (user) => {
          // Nothing one colleague loaded may be left for the next one on the same computer.
          client.clear();
          if (!user) return setState({ at: "signed-out", to });
          setState({ at: "opening" });
          const me = await staffMember(to.db, user.uid).catch(() => null);
          if (!me) return setState({ at: "stranger", to, email: user.email ?? "This account", uid: user.uid });
          setState({ at: "in", session: { me, source: liveSource(to.db, me), leave: () => void to.signOut() } });
        });
      },
      () => setState({ at: "no-database" }),
    );
    return () => {
      gone = true;
      stop();
    };
  }, [client]);
  if (state.at === "opening") return <Opening />;
  if (state.at === "no-database") return <NoDatabase />;
  if (state.at === "signed-out") return <SignIn signIn={state.to.signIn} />;
  if (state.at === "stranger")
    return <NotOnTheTeam email={state.email} uid={state.uid} leave={() => void state.to.signOut()} />;
  return <App session={state.session} />;
}
