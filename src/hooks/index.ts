"use client";
/** Interface hooks. Hooks that fetch live in ./use-api, so pages that show no listings never load the data layer. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useAvara } from "@/store";
import type { SavedItem } from "@/types";

export function useSaved(item: Omit<SavedItem, "at">) {
  const on = useAvara((s) => s.saved.some((x) => x.key === item.key)),
    toggle = useAvara((s) => s.toggleSave);
  return [on, () => toggle(item)] as const;
}
/** The user's home city, falling back to Delhi before saved state loads. */
export const useHomeCity = () => {
  const city = useAvara((s) => s.prefs.homeCity),
    set = useAvara((s) => s.setPrefs);
  return [city, (homeCity: string) => set({ homeCity })] as const;
};

export function useMedia(q: string) {
  const sub = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [q],
  );
  return useSyncExternalStore(
    sub,
    () => window.matchMedia(q).matches,
    () => false,
  );
}
export const useReduced = () => useMedia("(prefers-reduced-motion: reduce)");
/** True when artwork should hold still: the device asks for less motion, or the visitor paused it here. */
export function useStill() {
  const paused = useAvara((s) => s.still);
  return useReduced() || paused;
}
const never = () => () => {};
/** False during server render and hydration, true afterwards. For values that depend on the visitor's clock. */
export const useMounted = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Visibility for scenes and reveals. Returns [ref, on screen now, has ever been on screen]. */
export function useInView<T extends Element>({
  once = false,
  margin = "0px",
}: { once?: boolean; margin?: string } = {}) {
  const ref = useRef<T>(null),
    [seen, setSeen] = useState(false),
    [ever, setEver] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setSeen(e.isIntersecting);
        if (e.isIntersecting) setEver(true);
        if (e.isIntersecting && once) io.disconnect();
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, margin]);
  return [ref, seen, ever] as const;
}

/** The value once it has stopped changing, so a search asks once per pause and not once per letter. */
export function useSettled<T>(value: T, ms = 180) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/** On a slow phone someone can start typing before scripts arrive. This hands over what they wrote. */
export function useTypedEarly(
  ref: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  onText: (text: string) => void,
) {
  useEffect(() => {
    const text = ref.current?.value;
    if (text) onText(text);
  }, [ref, onText]);
}
