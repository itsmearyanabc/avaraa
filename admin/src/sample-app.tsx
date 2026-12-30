/** The panel on invented data, seen through any role. */
import { useMemo, useState } from "react";
import { App } from "./app";
import { sampleSource } from "./data/sample";
import type { Role } from "./data/types";

export function SampleApp() {
  const [source] = useState(() => sampleSource()),
    [role, lookAs] = useState<Role>("owner"),
    session = useMemo(() => ({ me: { ...source.me, role }, source, leave: () => {}, lookAs }), [source, role]);
  return <App session={session} />;
}
