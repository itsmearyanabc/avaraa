"use client";
import { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { MessageCircle, NotebookPen } from "lucide-react";
import { Photo, Print } from "@/components/brand/print";
import { IndiaMap } from "@/components/discovery/india-map";
import { Button, ButtonLink } from "@/components/ui/button";
import { cityById } from "@/data/cities";
import { destinationBySlug } from "@/data/destinations";
import { usePlanner } from "@/hooks/use-planner";
import { useUrlState } from "@/hooks/use-url-state";
import { cx, listOf, money, plural } from "@/lib/format";
import { useAvara } from "@/store";
import type { ChatMessage, PlanRequest } from "@/types";
import { ChatPanel, toRequest } from "./chat-panel";
import { FoldedMap, MapLoader } from "./folded-map";
import { BudgetLine } from "./budget-card";
import { Journal, SaveTrip } from "./journal";
import { fromQuery, summarise } from "./trip-details";

const IDEAS = [
  ["goa", -3, "lime"],
  ["manali", 2, "sunset"],
  ["udaipur", -1.5, "ocean"],
  ["meghalaya", 3, "sun"],
] as const;

/** The journal before anything is written in it. */
function BlankPage({ onSend }: { onSend: (r: PlanRequest) => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-10 pb-24 text-center lg:pt-20">
      <FoldedMap className="mx-auto max-w-xs sm:max-w-sm" />
      <h2 className="h-lg mt-6 text-teal">Your plan unfolds here</h2>
      <p className="mx-auto mt-2 max-w-md text-lg">
        Tell Avara what you feel like, or start with one of these and change everything later.
      </p>
      <ul className="mx-auto mt-9 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        {IDEAS.map(([slug, tilt, tape]) => {
          const d = destinationBySlug(slug)!;
          return (
            <li key={slug}>
              <button
                type="button"
                className="group block w-full transition-transform duration-300 ease-paper hover:-translate-y-1"
                onClick={() =>
                  onSend({ prompt: `Plan ${d.days[0]} days in ${d.name}`, destination: slug, days: d.days[0] })
                }
              >
                <Print
                  id={d.photos[0]}
                  alt=""
                  ratio="1/1"
                  tilt={tilt}
                  tape={tape}
                  sizes="170px"
                  caption={<span className="block text-center">{d.name}</span>}
                />
                <span className="sr-only">
                  Plan {d.days[0]} days in {d.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The places Avara suggested, laid out on the big page while the conversation waits for a choice. */
function Shortlist({ m, from, onSend }: { m: ChatMessage; from: string; onSend: (r: PlanRequest) => void }) {
  const home = cityById(from),
    list = m.options!.map((o) => ({ ...o, d: destinationBySlug(o.slug)! }));
  return (
    <div className="mx-auto w-full max-w-[66rem] px-5 pt-16 pb-20 xl:px-10">
      <h2 className="h-lg text-teal">Which way?</h2>
      <div className="mt-7 grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <ul className="space-y-7">
          {list.map(({ d, reason, estimate }, i) => (
            <li
              key={d.slug}
              className="sheet group grid gap-5 p-3 sm:grid-cols-[15rem_minmax(0,1fr)]"
              style={{ rotate: `${[-0.5, 0.6, -0.4][i % 3]}deg` }}
            >
              <div className="photo-img aspect-[4/3] sm:aspect-auto sm:min-h-44">
                <Photo id={d.photos[0]} alt="" sizes="260px" />
              </div>
              <div className="flex flex-col px-1 py-2 sm:pr-4">
                <h3 className="display text-3xl text-teal">{d.name}</h3>
                <p className="mt-1.5">{reason}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                  <p className="num">
                    <strong className="text-xl">{money(estimate)}</strong>{" "}
                    <span className="text-ink-soft">estimated</span>
                  </p>
                  <span className="flex gap-2">
                    <ButtonLink look="ghost" href={`/destinations/${d.slug}`}>
                      Look closer
                    </ButtonLink>
                    <Button
                      small
                      onClick={() => onSend({ ...m.brief, prompt: `Let's do ${d.name}`, destination: d.slug })}
                    >
                      Plan this
                    </Button>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="grain hidden bg-[#a9e4e4] p-5 xl:block" style={{ borderRadius: "6px 11px 7px 12px" }}>
          <IndiaMap
            title={`Map with ${listOf(list.map((x) => x.d.name))}`}
            home={{ id: home.id, label: home.name, coords: home.coords }}
            pins={list.map(({ d }) => ({ id: d.slug, label: d.name, coords: d.coords }))}
            numbered
          />
        </div>
      </div>
    </div>
  );
}

export function PlannerView() {
  const hydrated = useAvara((s) => s.hydrated),
    trip = useAvara((s) => s.trips.find((t) => t.id === s.activeTripId)),
    setActive = useAvara((s) => s.setActiveTrip),
    newChat = useAvara((s) => s.newChat),
    last = useAvara((s) => s.chat.at(-1)),
    home = useAvara((s) => s.prefs.homeCity);
  const { live, status, busy, send, stop } = usePlanner(),
    [pane, setPane] = useState<"chat" | "plan">("chat"),
    [params] = useUrlState(),
    query = params.toString();

  // A request that arrives in the address bar (from the homepage, a destination, a boarding pass) starts a new conversation.
  useEffect(() => {
    if (!hydrated || !query) return;
    const timer = setTimeout(() => {
      const q = new URLSearchParams(query),
        id = q.get("trip"),
        details = fromQuery(q),
        prompt = q.get("q")?.trim() ?? "";
      window.history.replaceState(null, "", window.location.pathname);
      if (id) {
        setActive(id);
        setPane("plan");
        return;
      }
      if (!prompt && !summarise(details).length) return;
      newChat();
      setPane("chat");
      void send(
        toRequest(
          prompt || (details.to ? `Plan ${destinationBySlug(details.to)!.name}` : "Find me somewhere"),
          details,
        ),
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [hydrated, query, newChat, send, setActive]);

  const start = (r: PlanRequest) => {
    setPane("chat");
    void send(r);
  };
  const drawing = busy && !live?.tripId && !live?.options && !live?.compare;
  return (
    <MotionConfig reducedMotion="user">
      <div className="lg:grid lg:grid-cols-[23rem_minmax(0,1fr)] xl:grid-cols-[25rem_minmax(0,1fr)]">
        <div
          role="group"
          aria-label="Show"
          className="relative z-20 flex justify-center gap-1 bg-sky px-4 pt-7 pb-1 lg:hidden"
        >
          <button
            type="button"
            className="slip flex-1 justify-center"
            aria-pressed={pane === "chat"}
            onClick={() => setPane("chat")}
          >
            <MessageCircle size={18} strokeWidth={2.3} aria-hidden /> Chat
          </button>
          <button
            type="button"
            className="slip flex-1 justify-center"
            aria-pressed={pane === "plan"}
            onClick={() => setPane("plan")}
          >
            <NotebookPen size={18} strokeWidth={2.3} aria-hidden /> Itinerary
            {trip && <span className="num font-normal">{plural(trip.days.length, "day")}</span>}
          </button>
        </div>

        <ChatPanel
          live={live}
          status={status}
          busy={busy}
          onSend={start}
          onStop={stop}
          onOpenPlan={() => {
            setPane("plan");
            window.scrollTo({ top: 0 });
          }}
          className={cx(
            "h-[calc(100dvh-4rem-4.75rem)] lg:sticky lg:top-[4.75rem] lg:h-[calc(100dvh-4.75rem)]",
            pane !== "chat" && "max-lg:hidden",
          )}
        />

        <section
          aria-label="Itinerary"
          aria-busy={busy}
          className={cx("min-w-0 bg-ivory lg:min-h-[calc(100dvh-4.75rem)]", pane !== "plan" && "max-lg:hidden")}
        >
          {!hydrated ? (
            <div className="px-5 pt-16">
              <div className="skeleton mx-auto h-[70dvh] max-w-3xl" />
            </div>
          ) : drawing && !trip ? (
            <div className="grid min-h-[70dvh] place-items-center px-6">
              <MapLoader status={status ?? "Drawing it up..."} className="w-full" />
            </div>
          ) : trip ? (
            <div className={cx("transition-opacity duration-300", drawing && "opacity-55")}>
              <Journal key={trip.id} trip={trip} />
            </div>
          ) : last?.options && !busy ? (
            <Shortlist m={last} from={last.brief?.from ?? home} onSend={start} />
          ) : (
            <BlankPage onSend={start} />
          )}
          {trip && (
            <div className="sheet fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
              <BudgetLine trip={trip} className="min-w-0 flex-1" />
              <SaveTrip trip={trip} small />
            </div>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}
