"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useAvara } from "@/store";

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  const still = useAvara((s) => s.still);
  useEffect(() => {
    void useAvara.persist.rehydrate();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.still = String(still);
  }, [still]);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
