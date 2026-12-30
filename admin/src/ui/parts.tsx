/** The small pieces every page is made of. */
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { cx } from "./format";
import { A, go, useSearch } from "./router";

/** Page title. Takes the focus when a page opens, so screen readers say where they are. */
export function Head({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${title} | Avara admin`;
    ref.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 lg:mb-8">
      <div>
        <h1 ref={ref} tabIndex={-1} className="display text-4xl text-teal lg:text-5xl">
          {title}
        </h1>
        {lead && <p className="mt-2 max-w-2xl text-ink-soft">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function Leaf({
  title,
  mark,
  note,
  aside,
  children,
  className,
  ...rest
}: Omit<ComponentPropsWithoutRef<"section">, "title"> & {
  title?: string;
  /** A small icon in front of the title. */ mark?: ReactNode;
  note?: ReactNode;
  aside?: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={title && id} className={cx("leaf min-w-0 p-5 sm:p-7", className)} {...rest}>
      {title && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h2 id={id} className="flex items-center gap-2 text-xl font-bold tracking-tight text-teal">
              {mark}
              {title}
            </h2>
            {note && <p className="mt-0.5 max-w-2xl text-[0.9375rem] text-ink-soft">{note}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Button({
  look = "teal",
  className,
  busy,
  children,
  disabled,
  ...rest
}: ComponentPropsWithoutRef<"button"> & { look?: "lime" | "teal" | "paper" | "ghost"; busy?: boolean }) {
  const looks = { lime: "btn btn-sm", teal: "btn btn-teal btn-sm", paper: "btn btn-paper btn-sm", ghost: "btn-ghost" };
  return (
    <button type="button" className={cx(looks[look], className)} disabled={disabled || busy} {...rest}>
      {busy ? "One moment\u2026" : children}
    </button>
  );
}

/** A row of choices kept in the address, so a view can be bookmarked or sent to a colleague. */
export function Choices<T extends string>({
  name,
  param = "show",
  options,
  value,
}: {
  name: string;
  param?: string;
  options: { key: T; name: string; count?: number }[];
  value: T;
}) {
  const search = useSearch();
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          className="slip"
          aria-pressed={o.key === value}
          onClick={() => {
            search.set(param, o.key);
            go(`${location.pathname}?${search}`, true);
          }}
        >
          {o.name}
          {o.count !== undefined && <span className="num font-normal">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

type Tone = "plain" | "good" | "warn" | "bad";
/** A state in a word. The word carries the meaning, and the colour only helps you find it. */
export function Tag({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    plain: "bg-sand text-ink",
    good: "bg-[#d5f0e4] text-teal",
    warn: "bg-sun text-ink",
    bad: "bg-sunset-deep text-paper",
  };
  return (
    <span
      className={cx(
        "inline-block rounded-[4px_6px_3px_6px] px-2 py-0.5 text-sm font-bold whitespace-nowrap",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}) {
  const id = useId(),
    about = error || hint ? `${id}-about` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-bold text-teal">
        {label}
      </label>
      {children({ id, "aria-describedby": about, "aria-invalid": error ? true : undefined })}
      {about && (
        <p
          id={about}
          role={error ? "alert" : undefined}
          className={cx("mt-1.5 text-sm", error ? "font-bold text-sunset-deep" : "text-ink-soft")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** Asks for a reason before something that affects a person or a business. The reason goes into the history. */
export function Reason({
  label,
  hint = "At least ten characters. It goes into the history, where nobody can change it.",
  action,
  look = "teal",
  run,
  cancel,
}: {
  label: string;
  hint?: string;
  action: string;
  look?: "lime" | "teal" | "paper";
  run: (why: string) => Promise<boolean>;
  cancel?: () => void;
}) {
  const [why, setWhy] = useState(""),
    [error, setError] = useState<string>(),
    [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (why.trim().length < 10) return setError("Say a little more. Ten characters or so.");
        setError(undefined);
        setBusy(true);
        const done = await run(why.trim());
        setBusy(false);
        if (done) setWhy("");
      }}
    >
      <Field label={label} hint={hint} error={error}>
        {(props) => (
          <textarea
            {...props}
            className="field"
            rows={3}
            maxLength={900}
            value={why}
            onChange={(e) => setWhy(e.target.value)}
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" look={look} busy={busy}>
          {action}
        </Button>
        {cancel && (
          <Button look="ghost" onClick={cancel}>
            Never mind
          </Button>
        )}
      </div>
    </form>
  );
}

export function Dialog({
  open,
  close,
  title,
  children,
}: {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="dlg dlg-bottom bg-paper text-ink backdrop:bg-teal-deep/60"
    >
      {open && (
        <div className="max-h-[inherit] overflow-y-auto p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={id} className="pt-1.5 text-xl font-bold tracking-tight text-teal">
              {title}
            </h2>
            <button type="button" className="icon-btn -mt-1 -mr-2" onClick={close} aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** As much of a query as a page needs to show it. */
interface Answer<T> {
  data: T | undefined;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}
/** Something is loading, went wrong, is empty, or is there: every list on every page says which. */
export function Load<T>({
  from,
  empty,
  lines = 4,
  children,
}: {
  from: Answer<T>;
  empty?: { when: (data: T) => boolean; say: ReactNode };
  lines?: number;
  children: (data: T) => ReactNode;
}) {
  if (from.isError && from.data === undefined)
    return (
      <div role="alert" className="grid justify-items-start gap-3 py-2">
        <p>
          <b>This didn&rsquo;t load.</b> The connection may have dropped, or your role doesn&rsquo;t include it.
        </p>
        <Button look="paper" onClick={() => from.refetch()} busy={from.isFetching}>
          Try again
        </Button>
      </div>
    );
  if (from.data === undefined)
    return (
      <div role="status" aria-label="Loading" className="grid gap-3 py-1">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="skeleton block h-9" style={{ width: `${100 - ((i * 17) % 40)}%` }} />
        ))}
      </div>
    );
  if (empty?.when(from.data)) return <div className="py-2 text-ink-soft">{empty.say}</div>;
  // While fresh numbers are on their way the old ones stay put, slightly faded.
  return <div className={cx("transition-opacity", from.isFetching && "opacity-60")}>{children(from.data)}</div>;
}

const NoticeContext = createContext<(text: string, bad?: boolean) => void>(() => {});
export function Notices({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ text: string; bad?: boolean; n: number }>();
  const say = useCallback(
    (text: string, bad?: boolean) => setNotice((last) => ({ text, bad, n: (last?.n ?? 0) + 1 })),
    [],
  );
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <NoticeContext value={say}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
        {notice && (
          <p
            key={notice.n}
            className={cx(
              "pointer-events-auto max-w-md rounded-[6px_10px_7px_12px] px-5 py-3 font-bold shadow-[0_14px_30px_-12px_rgb(6_38_40/0.6)]",
              notice.bad ? "bg-sunset-deep text-paper" : "bg-teal text-ivory",
            )}
          >
            {notice.text}
          </p>
        )}
      </div>
    </NoticeContext>
  );
}

/** Runs a change, says how it went, and refreshes everything on screen that could have changed with it. */
export function useAct() {
  const say = use(NoticeContext),
    client = useQueryClient();
  return useCallback(
    async (run: () => Promise<unknown>, done: string) => {
      try {
        await run();
      } catch {
        say(
          "That didn\u2019t go through, and nothing was changed. Try again, or check that your role allows it.",
          true,
        );
        return false;
      }
      say(done);
      await client.invalidateQueries({ queryKey: ["records"] });
      return true;
    },
    [say, client],
  );
}

export const Back = ({ href, children }: { href: string; children: ReactNode }) => (
  <p className="mb-4">
    <A href={href} className="link font-bold text-teal">
      <span aria-hidden>&larr; </span>
      {children}
    </A>
  </p>
);
/** Label and value pairs, side by side. */
export const Facts = ({ items }: { items: [label: string, value: ReactNode][] }) => (
  <dl className="rows">
    {items.map(([label, value]) => (
      <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-2.5">
        <dt className="text-ink-soft">{label}</dt>
        <dd className="text-right font-semibold break-words">{value}</dd>
      </div>
    ))}
  </dl>
);
