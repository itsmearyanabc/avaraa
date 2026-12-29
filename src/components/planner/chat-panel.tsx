"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, History, SlidersHorizontal, Square, SquarePen, X } from "lucide-react";
import { Art } from "@/components/brand/art";
import { Photo } from "@/components/brand/print";
import { Dialog } from "@/components/ui/dialog";
import { destinationBySlug } from "@/data/destinations";
import { moodById } from "@/data/moods";
import { useHomeCity, useTypedEarly } from "@/hooks";
import { legTo } from "@/lib/budget";
import { cx, hours, money, plural, scriptOf } from "@/lib/format";
import { asset } from "@/lib/site";
import { useAvara } from "@/store";
import type { ChatMessage, PlanRequest } from "@/types";
import { MapLoader } from "./folded-map";
import { summarise, TripDetailsDialog, type Details } from "./trip-details";

/** Turn the optional details form into the fields a planning request understands. */
export const toRequest = (prompt: string, d: Details): PlanRequest => ({
  prompt,
  from: d.from,
  destination: d.to,
  budget: d.budget,
  startDate: d.start,
  days: d.days,
  travellers: d.people,
  type: d.type,
  moods: d.moods,
});

const STARTERS = [
  "Take me to the beach",
  "Plan a weekend escape",
  "I want mountains",
  "Plan a date",
  "Something near me",
  "Surprise me",
];
/** Suggestions that lead to a page rather than another message. */
const PAGES: Record<string, string> = { "Open the date planner": "/date-night", "Show me what's nearby": "/nearby" };

function Avatar() {
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center bg-teal"
      style={{ borderRadius: "52% 48% 46% 54% / 48% 54% 46% 52%" }}
    >
      <Art name="plane" sizes="40px" className="h-auto w-6" />
    </span>
  );
}

function Chips({ chips, onPick }: { chips: string[]; onPick: (s: string) => void }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Suggested replies">
      {chips.map((c) => (
        <li key={c}>
          {PAGES[c] ? (
            <Link href={PAGES[c]} className="slip">
              {c}
              <ArrowRight size={16} strokeWidth={2.6} aria-hidden />
            </Link>
          ) : (
            <button type="button" className="slip" onClick={() => onPick(c)}>
              {c}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Three places to choose from. */
function Options({
  options,
  onPick,
}: {
  options: NonNullable<ChatMessage["options"]>;
  onPick?: (slug: string) => void;
}) {
  return (
    <ul className="space-y-3">
      {options.map((o, i) => {
        const d = destinationBySlug(o.slug)!;
        return (
          <li
            key={o.slug}
            className="a-rise sheet flex gap-3.5 p-2.5"
            style={{ "--delay": `${i * 0.08}s` } as React.CSSProperties}
          >
            <Link
              href={`/destinations/${d.slug}`}
              className="photo-img block w-24 shrink-0 self-stretch"
              aria-label={`About ${d.name}`}
            >
              <Photo id={d.photos[0]} alt="" sizes="96px" />
            </Link>
            <div className="min-w-0 flex-1 py-0.5">
              <p className="display text-xl text-teal">{d.name}</p>
              <p className="mt-0.5 text-[0.9375rem]/snug">{o.reason}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="num text-[0.9375rem] font-semibold">about {money(o.estimate)}</p>
                {onPick && (
                  <button
                    type="button"
                    className="btn btn-sm px-3.5!"
                    onClick={() => onPick(o.slug)}
                    aria-label={`Plan ${d.name}`}
                  >
                    Plan this
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Compare({ slugs }: { slugs: string[] }) {
  const [home] = useHomeCity(),
    ds = slugs.map((s) => destinationBySlug(s)!),
    month = new Date().getMonth() + 1;
  const rows: [string, (d: (typeof ds)[number]) => ReactNode][] = [
    [
      "Good for",
      (d) =>
        d.moods
          .slice(0, 2)
          .map((m) => moodById(m).noun)
          .join(", "),
    ],
    ["Stay", (d) => `${d.days[0]} to ${d.days[1]} days`],
    ["A day costs", (d) => `from ${money(d.perDay.budget)}`],
    [
      "Getting there",
      (d) => {
        const l = legTo(home, d.slug);
        return `${l.mode}, ${hours(l.hours)}`;
      },
    ],
    ["Right now", (d) => (d.bestMonths.includes(month) ? "In season" : "Off-season")],
  ];
  return (
    <div className="sheet overflow-x-auto p-3" tabIndex={0} role="region" aria-label="Comparison, scrolls sideways">
      <table className="w-full min-w-[19rem] text-left text-[0.9375rem]">
        <thead>
          <tr>
            <td className="w-20" />
            {ds.map((d) => (
              <th key={d.slug} scope="col" className="px-2 pb-2 align-bottom">
                <span className="photo-img mb-1.5 block aspect-[4/3]">
                  <Photo id={d.photos[0]} alt="" sizes="110px" />
                </span>
                <Link href={`/destinations/${d.slug}`} className="display text-lg text-teal hover:underline">
                  {d.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-dashed divide-[#c9b988]">
          {rows.map(([l, get]) => (
            <tr key={l}>
              <th scope="row" className="py-2 pr-1 align-top font-semibold">
                {l}
              </th>
              {ds.map((d) => (
                <td key={d.slug} className="px-2 py-2 align-top">
                  {get(d)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Structured summary of a plan inside the conversation. */
function PlanCard({ id, onOpen }: { id: string; onOpen: () => void }) {
  const trip = useAvara((s) => s.trips.find((t) => t.id === id)),
    current = useAvara((s) => s.activeTripId === id),
    activate = useAvara((s) => s.setActiveTrip);
  if (!trip) return <p className="text-ink-soft">That plan has since been deleted.</p>;
  return (
    <button
      type="button"
      onClick={() => {
        activate(id);
        onOpen();
      }}
      className="group sheet flex w-full items-center gap-3.5 p-2.5 text-left"
    >
      <span className="photo-img block size-16 shrink-0">
        <Photo id={destinationBySlug(trip.destinations[0])!.photos[0]} alt="" sizes="64px" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="display block truncate text-lg text-teal">{trip.title}</span>
        <span className="block text-[0.9375rem] text-ink-soft">
          {plural(
            trip.days.reduce((n, d) => n + d.items.filter((i) => i.kind !== "transit").length, 0),
            "thing",
          )}{" "}
          to do{current ? "" : ". Open to edit"}
        </span>
      </span>
      <ArrowRight
        size={20}
        strokeWidth={2.6}
        aria-hidden
        className={cx("mr-1 shrink-0 text-teal transition-transform group-hover:translate-x-1", current && "lg:hidden")}
      />
    </button>
  );
}

function Message({
  m,
  last,
  busy,
  onSend,
  onPlace,
  onOpenPlan,
}: {
  m: ChatMessage;
  last: boolean;
  busy: boolean;
  onSend: (s: string) => void;
  onPlace: (slug: string) => void;
  onOpenPlan: () => void;
}) {
  if (m.role === "user")
    return (
      <li data-asked className="flex justify-end pl-10">
        <p
          lang={scriptOf(m.text)}
          className="bg-lime/60 px-4 py-2.5 whitespace-pre-line text-teal"
          style={{ borderRadius: "12px 16px 4px 14px" }}
        >
          <span className="sr-only">You: </span>
          {m.text}
        </p>
      </li>
    );
  return (
    <li className="flex gap-3">
      <Avatar />
      <div className="min-w-0 flex-1 space-y-3 pt-1">
        {m.text && (
          <p lang={scriptOf(m.text)} className="whitespace-pre-line">
            <span className="sr-only">Avara: </span>
            {m.text}
          </p>
        )}
        {m.options && <Options options={m.options} onPick={busy ? undefined : onPlace} />}
        {m.compare && <Compare slugs={m.compare} />}
        {m.tripId && <PlanCard id={m.tripId} onOpen={onOpenPlan} />}
        {last && !busy && m.chips && <Chips chips={m.chips} onPick={onSend} />}
      </div>
    </li>
  );
}

function PastChats({ open, onClose }: { open: boolean; onClose: () => void }) {
  const history = useAvara((s) => s.history),
    openChat = useAvara((s) => s.openChat),
    drop = useAvara((s) => s.dropChat);
  return (
    <Dialog open={open} onClose={onClose} title="Earlier conversations" side="bottom">
      {history.length ? (
        <ul className="divide-y divide-dashed divide-[#c9b988]">
          {history.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  openChat(c.id);
                  onClose();
                }}
                className="min-h-14 min-w-0 flex-1 py-2.5 text-left"
              >
                <span className="block truncate font-semibold">{c.title}</span>
                <span className="block text-[0.9375rem] text-ink-soft">
                  {new Date(c.at).toLocaleDateString("en-IN", { day: "numeric", month: "long" })},{" "}
                  {plural(c.messages.length, "message")}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn text-ink-soft"
                onClick={() => drop(c.id)}
                aria-label={`Delete "${c.title}"`}
              >
                <X size={19} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-ink-soft">
          Nothing here yet. When you start a new conversation, the old one is kept here on this device.
        </p>
      )}
    </Dialog>
  );
}

export function ChatPanel({
  live,
  status,
  busy,
  onSend,
  onStop,
  onOpenPlan,
  className,
}: {
  live: ChatMessage | null;
  status: string | null;
  busy: boolean;
  onSend: (r: PlanRequest) => void;
  onStop: () => void;
  onOpenPlan: () => void;
  className?: string;
}) {
  const chat = useAvara((s) => s.chat),
    newChat = useAvara((s) => s.newChat),
    past = useAvara((s) => s.history.length);
  const [text, setText] = useState(""),
    [details, setDetails] = useState<Details>({}),
    [form, setForm] = useState(false),
    [archive, setArchive] = useState(false);
  const log = useRef<HTMLDivElement>(null),
    box = useRef<HTMLTextAreaElement>(null),
    slips = summarise(details),
    ready = !!text.trim() || slips.length > 0;
  useTypedEarly(box, setText);

  // Follow the conversation as it grows, but never push the question that started it off the top.
  const pinned = useRef(true),
    size = `${chat.length}-${live?.text.length ?? 0}-${status}-${live?.options?.length ?? 0}`;
  useEffect(() => {
    const el = log.current;
    if (chat.at(-1)?.role === "user") pinned.current = true;
    if (!el || !pinned.current) return;
    const asked = [...el.querySelectorAll<HTMLElement>("[data-asked]")].at(-1);
    el.scrollTop = Math.min(el.scrollHeight - el.clientHeight, asked ? asked.offsetTop - 12 : Infinity);
  }, [size, chat]);

  const send = (prompt: string) => {
    if (busy) return;
    const said = prompt.trim() || (details.to ? `Plan ${destinationBySlug(details.to)!.name}` : "Find me somewhere");
    setText("");
    setDetails({});
    onSend(toRequest(said, details));
  };

  return (
    <section aria-label="Conversation with Avara" className={cx("grain flex min-h-0 flex-col bg-sky", className)}>
      <header className="flex items-center gap-1 px-4 pt-3 pb-2 sm:px-5 lg:pt-11">
        <h1 className="h-md mr-auto text-teal">Plan with Avara</h1>
        {past > 0 && (
          <button
            type="button"
            className="icon-btn text-teal"
            onClick={() => setArchive(true)}
            aria-label="Earlier conversations"
          >
            <History size={21} strokeWidth={2.2} />
          </button>
        )}
        {chat.length > 0 && (
          <button
            type="button"
            className="icon-btn -mr-1.5 text-teal"
            disabled={busy}
            onClick={() => {
              newChat();
              setText("");
              setDetails({});
              box.current?.focus();
            }}
            aria-label="Start a new conversation"
          >
            <SquarePen size={21} strokeWidth={2.2} />
          </button>
        )}
      </header>

      <div
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
      >
        <ul className="space-y-6">
          <li className="flex gap-3">
            <Avatar />
            <div className="min-w-0 flex-1 space-y-3 pt-1">
              <p>
                Hey, I&rsquo;m Avara. Give me a place, a mood or a budget and I&rsquo;ll draw up the days. English,
                Hindi, Hinglish, sab chalega.
              </p>
              {!chat.length && !live && <Chips chips={STARTERS} onPick={send} />}
            </div>
          </li>
          {chat.map((m, i) => (
            <Message
              key={m.id}
              m={m}
              last={i === chat.length - 1}
              busy={busy}
              onSend={send}
              onPlace={(slug) =>
                onSend({ ...m.brief, prompt: `Let's do ${destinationBySlug(slug)!.name}`, destination: slug })
              }
              onOpenPlan={onOpenPlan}
            />
          ))}
          {live && (live.text || live.tripId || live.options) && (
            <Message m={live} last={false} busy onSend={send} onPlace={() => {}} onOpenPlan={onOpenPlan} />
          )}
          {status && (
            <li className="lg:hidden">
              <MapLoader small status={status} />
            </li>
          )}
          {status && (
            <li className="hidden items-center gap-3 lg:flex">
              <Avatar />
              <p className="hand text-lg text-teal">{status}</p>
            </li>
          )}
        </ul>
        {/* Announce finished replies once, instead of every few words. */}
        <p className="sr-only" role="status">
          {busy ? "Avara is working on it" : (chat.at(-1)?.role === "avara" && chat.at(-1)!.text) || ""}
        </p>
      </div>

      <form
        action={asset("/plan")}
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) send(text);
          else box.current?.focus();
        }}
        className="px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4"
      >
        <div className="sheet p-2" style={{ borderRadius: "8px 13px 7px 14px" }}>
          {slips.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 px-1 pt-1 pb-2" aria-label="Trip details">
              {slips.map((s) => (
                <li
                  key={s.key}
                  className="flex items-center rounded-[4px_7px_4px_6px] bg-lime/55 pl-2.5 text-[0.9375rem] font-semibold text-teal"
                >
                  {s.label}
                  <button
                    type="button"
                    className="grid size-8 place-items-center"
                    aria-label={`Remove ${s.label}`}
                    onClick={() => setDetails({ ...details, [s.key]: undefined })}
                  >
                    <X size={15} strokeWidth={2.8} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label htmlFor="chat-box" className="sr-only">
            Message Avara
          </label>
          <textarea
            ref={box}
            id="chat-box"
            name="q"
            data-inset
            rows={1}
            value={text}
            maxLength={600}
            onChange={(e) => setText(e.target.value)}
            placeholder={chat.length ? "Change anything, or ask" : "3 days in Goa under ₹15,000"}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (ready) send(text);
              }
            }}
            className="block max-h-36 min-h-11 w-full resize-none bg-transparent px-2.5 py-2 text-[1.0625rem] outline-none [field-sizing:content] placeholder:text-[#5d716e]"
          />
          <div className="flex items-center justify-between">
            <button type="button" className="btn-ghost text-teal" onClick={() => setForm(true)}>
              <SlidersHorizontal size={18} strokeWidth={2.4} aria-hidden /> Details
            </button>
            {busy ? (
              <button type="button" className="btn btn-teal btn-sm" onClick={onStop}>
                <Square size={14} fill="currentColor" aria-hidden /> Stop
              </button>
            ) : (
              <button type="submit" className="btn btn-sm group/send gap-1.5 pr-3!" aria-label="Send">
                Send
                <Art
                  name="plane"
                  sizes="48px"
                  className="h-6 w-auto brightness-[0.28] transition-transform duration-500 ease-paper group-hover/send:translate-x-1 group-hover/send:-translate-y-1"
                />
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 px-1 text-center text-sm text-ink-soft">
          Demo planner with sample data. Check the details before you book.
        </p>
      </form>
      <TripDetailsDialog open={form} onClose={() => setForm(false)} value={details} onChange={setDetails} />
      <PastChats open={archive} onClose={() => setArchive(false)} />
    </section>
  );
}
