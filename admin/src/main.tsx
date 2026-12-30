import "@fontsource-variable/dm-sans";
import "@fontsource/bagel-fat-one/latin-400.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Opening } from "./pages/door";
import "./styles.css";
import { Notices } from "./ui/parts";

// The build swaps MODE for its value, so the published panel doesn't contain the sample people at all.
const Panel =
  import.meta.env.MODE === "sample"
    ? lazy(() => import("./sample-app").then((m) => ({ default: m.SampleApp })))
    : lazy(() => import("./live-app").then((m) => ({ default: m.LiveApp })));

const client = new QueryClient({
  defaultOptions: {
    // Counting costs a little each time, so numbers are kept for five minutes. "Count again" asks anew.
    queries: { staleTime: 5 * 60_000, gcTime: 10 * 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <Notices>
        <Suspense fallback={<Opening />}>
          <Panel />
        </Suspense>
      </Notices>
    </QueryClientProvider>
  </StrictMode>,
);
