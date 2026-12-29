"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { uid } from "@/lib/format";
import { languageOf, voice } from "@/lib/planner/voice";
import { api } from "@/services";
import { useAvara } from "@/store";
import type { ChatMessage, PlanRequest } from "@/types";

/**
 * Runs one planner request at a time.
 * The reply being streamed lives in local state and is written to the store once, when it is finished,
 * so that every few words do not trigger a write to localStorage.
 */
export function usePlanner() {
  const [live, setLive] = useState<ChatMessage | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const run = useRef<AbortController | null>(null);

  const stop = useCallback(() => run.current?.abort(), []);
  useEffect(() => stop, [stop]);

  const send = useCallback(async (request: PlanRequest) => {
    if (run.current) return;
    const control = new AbortController();
    run.current = control;

    const store = useAvara.getState();
    const at = new Date().toISOString();
    store.pushChat({ id: uid("m"), role: "user", text: request.prompt, at });

    let reply: ChatMessage = { id: uid("m"), role: "avara", text: "", at };
    const patch = (p: Partial<ChatMessage>) => {
      reply = { ...reply, ...p };
      setLive(reply);
    };
    setStatus("Reading your note...");
    setLive(reply);

    try {
      const trip = store.trips.find((t) => t.id === store.activeTripId);
      const { homeCity, language, moods, tier, dna, tripBudget } = store.prefs,
        taste = store.privacy.personalise ? { moods, tier, dna, tripBudget } : undefined;
      for await (const e of api.planner.stream(request, { trip, homeCity, language, taste }, control.signal)) {
        if (e.type === "status") setStatus(e.text);
        else if (e.type === "text") {
          setStatus(null);
          patch({ text: reply.text + e.delta });
        } else if (e.type === "trip") {
          store.upsertTrip(e.trip);
          store.setActiveTrip(e.trip.id);
          patch({ tripId: e.trip.id });
        } else if (e.type === "options") patch({ options: e.options, brief: e.brief });
        else if (e.type === "compare") patch({ compare: e.slugs });
        else if (e.type === "chips") patch({ chips: e.chips });
        else if (e.type === "error") throw new Error(e.text);
      }
    } catch (error) {
      const stopped = error instanceof DOMException && error.name === "AbortError";
      const say = voice(languageOf(request.prompt, store.prefs.language));
      patch(stopped ? { text: reply.text || say.stopped } : { text: say.lost, chips: [request.prompt] });
    } finally {
      useAvara.getState().pushChat(reply);
      run.current = null;
      setLive(null);
      setStatus(null);
    }
  }, []);

  return { live, status, busy: live !== null, send, stop };
}
