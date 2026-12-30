"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { followTabs, restore, useAvara } from "@/store";

/** Runs while someone is signed in, and saves what changes. Everybody else never downloads it. */
function useSync() {
  const who = useAvara((s) => (HAS_ACCOUNTS && s.account && s.user?.provenance === "live" ? s.user.id : null)),
    since = useAvara((s) => s.account?.since);
  useEffect(() => {
    if (!who || !since) return;
    let stop = () => {},
      over = false;
    const begin = () =>
      import("@/store/sync").then(
        (m) => {
          if (!over) stop = m.start(who);
        },
        () => {
          // The code itself couldn't be fetched. Say so, and try again once there is a connection.
          if (over) return;
          useAvara.setState((s) => ({ sync: { ...s.sync, state: "offline" } }));
          window.addEventListener("online", begin, { once: true });
        },
      );
    void begin();
    return () => {
      over = true;
      window.removeEventListener("online", begin);
      stop();
    };
  }, [who, since]);
}

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  const still = useAvara((s) => s.still);
  useEffect(() => {
    const stop = followTabs();
    restore();
    return stop;
  }, []);
  useSync();
  useEffect(() => {
    document.documentElement.dataset.still = String(still);
  }, [still]);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
