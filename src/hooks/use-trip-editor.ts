"use client";
import { useCallback } from "react";
import { useAvara } from "@/store";
import type { Trip } from "@/types";

/** Apply a pure edit to a stored trip. Pass a sentence to confirm it with an Undo. */
export function useTripEditor(id: string) {
  const toast = useAvara((s) => s.toast),
    upsert = useAvara((s) => s.upsertTrip);
  return useCallback(
    (edit: (t: Trip) => Trip, said?: string) => {
      const before = useAvara.getState().trips.find((t) => t.id === id);
      if (!before) return;
      const after = edit(before);
      if (after === before) return;
      upsert(after);
      if (said) toast(said, { label: "Undo", run: () => upsert(before) });
    },
    [id, toast, upsert],
  );
}
