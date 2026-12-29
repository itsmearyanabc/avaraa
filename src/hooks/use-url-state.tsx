"use client";
import { useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Patch = Record<string, string | undefined | null | false>;
type SetUrl = (patch: Patch, mode?: "replace" | "push") => void;
const Address = createContext<readonly [params: URLSearchParams, set: SetUrl, ready: boolean] | null>(null);

/** Reports the address on arrival and whenever a link, the back button or one of our own changes moves it. */
function Listen({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useLayoutEffect(() => onChange(search), [search, onChange]);
  return null;
}

/**
 * Keeps a page's filters in the address bar, so a filtered view can be bookmarked, shared and reached with the back button.
 *
 * Everything inside is part of the static HTML, drawn with no filters, and picks up the real ones once scripts run.
 * Calling useSearchParams in the page itself would leave the whole page out of that HTML.
 */
export function UrlState({ children }: { children: ReactNode }) {
  const [{ search, ready }, setState] = useState({ search: "", ready: false });
  const latest = useRef<string | null>(null),
    sent = useRef<string[]>([]),
    listening = useRef(false);

  const heard = useCallback((now: string) => {
    // Something was typed before the address had been read. The typing is newer.
    const first = !listening.current;
    listening.current = true;
    if (first && sent.current.length) return;

    // The router confirms our own changes a moment late. While a newer one is on its way, an older confirmation is ignored,
    // otherwise someone typing quickly would see letters disappear.
    const i = sent.current.indexOf(now);
    sent.current = i < 0 ? [] : sent.current.slice(i + 1);
    if (sent.current.length) return;
    latest.current = now;
    setState((s) => (s.ready && s.search === now ? s : { search: now, ready: true }));
  }, []);

  const set = useCallback<SetUrl>((patch, mode = "replace") => {
    const q = new URLSearchParams(latest.current ?? window.location.search);
    for (const [k, v] of Object.entries(patch))
      if (v) q.set(k, v);
      else q.delete(k);
    const next = q.toString();
    if (next === latest.current) return;
    latest.current = next;
    sent.current.push(next);
    setState({ search: next, ready: true });
    // Safari refuses more than 100 address changes in 30 seconds. The page has already updated, so only the address misses one.
    try {
      window.history[mode === "push" ? "pushState" : "replaceState"](
        null,
        "",
        `${window.location.pathname}${next && `?${next}`}`,
      );
    } catch {
      sent.current.pop();
    }
  }, []);

  const value = useMemo(() => [new URLSearchParams(search), set, ready] as const, [search, set, ready]);
  return (
    <Address.Provider value={value}>
      <Suspense fallback={null}>
        <Listen onChange={heard} />
      </Suspense>
      {children}
    </Address.Provider>
  );
}

/** [filters, change them, false until the address has been read]. Needs a <UrlState> around the page. */
export function useUrlState() {
  const value = useContext(Address);
  if (!value) throw new Error("useUrlState needs a <UrlState> around the page");
  return value;
}
