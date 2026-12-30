"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { followTabs, restore, useAvara } from "@/store";
import { keepInStep } from "@/store/late";

/** Runs while someone is signed in, and saves what changes. Everybody else never downloads it. */
function useSync() {
  const who = useAvara((s) => (HAS_ACCOUNTS && s.account && s.user?.provenance === "live" ? s.user.id : null)),
    since = useAvara((s) => s.account?.since);
  useEffect(() => (who && since ? keepInStep(who) : undefined), [who, since]);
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
