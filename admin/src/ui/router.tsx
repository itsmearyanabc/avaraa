/** A few pages don't need a routing library: this keeps the address bar, the back button and the page in step. */
import { useSyncExternalStore, type ComponentPropsWithoutRef } from "react";

const MOVED = "avara:moved";
const listen = (tell: () => void) => {
  window.addEventListener("popstate", tell);
  window.addEventListener(MOVED, tell);
  return () => {
    window.removeEventListener("popstate", tell);
    window.removeEventListener(MOVED, tell);
  };
};
export const usePath = () => useSyncExternalStore(listen, () => location.pathname);
export const useSearch = () => new URLSearchParams(useSyncExternalStore(listen, () => location.search));

/** Opens a page of the panel. `replace` is for filters, so the back button leaves the page and not the filter. */
export function go(href: string, replace = false) {
  history[replace ? "replaceState" : "pushState"](null, "", href);
  window.dispatchEvent(new Event(MOVED));
  if (!replace) window.scrollTo(0, 0);
}

export function A({ href, onClick, ...rest }: ComponentPropsWithoutRef<"a"> & { href: string }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        // Leave new tabs, downloads and the middle button to the browser.
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(href);
      }}
      {...rest}
    />
  );
}
