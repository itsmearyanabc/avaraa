"use client";
import type { ReactNode } from "react";
import { BadgeCheck, CircleDashed, FlaskConical, X } from "lucide-react";
import { Art, type ArtName } from "@/components/brand/art";
import { cx } from "@/lib/format";
import { useAvara } from "@/store";
import type { VerificationRecord } from "@/types";

export function Empty({
  art,
  title,
  children,
  action,
  className,
  heading: H = "h2",
}: {
  art: ArtName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  heading?: "h1" | "h2" | "h3";
}) {
  return (
    <div className={cx("mx-auto flex max-w-md flex-col items-center px-4 py-12 text-center", className)}>
      <Art name={art} className="h-36 w-auto" sizes="200px" />
      <H className="h-md mt-5 text-teal">{title}</H>
      {children && <p className="mt-2 text-ink-soft">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
export const Failure = ({ retry, what = "this page" }: { retry: () => void; what?: string }) => (
  <Empty
    art="boat"
    title="We drifted off course"
    action={
      <button type="button" className="btn" onClick={retry}>
        Try again
      </button>
    }
  >
    We couldn&rsquo;t load {what}. Check your connection, then have another go.
  </Empty>
);
export const Skeletons = ({ n = 6, className, item = "h-80" }: { n?: number; className?: string; item?: string }) => (
  <div className={className} aria-busy="true">
    <span className="sr-only" role="status">
      Loading
    </span>
    {Array.from({ length: n }, (_, i) => (
      <div key={i} aria-hidden className={cx("skeleton", item)} />
    ))}
  </div>
);

/** Marks sample content. Used wherever a record could be mistaken for a live listing. */
export const DemoTag = ({
  children = "Sample listing",
  className,
  dark,
}: {
  children?: ReactNode;
  className?: string;
  dark?: boolean;
}) => (
  <span
    className={cx(
      "inline-flex items-center gap-1.5 text-sm font-semibold",
      dark ? "text-ivory/85" : "text-ink-soft",
      className,
    )}
  >
    <FlaskConical size={16} strokeWidth={2.2} aria-hidden className="mt-0.5 shrink-0" />
    {children}
  </span>
);
export function Verified({ record, className }: { record: VerificationRecord; className?: string }) {
  const ok = record.status === "verified",
    demo = record.provenance === "demo" ? " (demo)" : "";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 text-sm font-semibold",
        ok ? "text-ocean-deep" : "text-ink-soft",
        className,
      )}
    >
      {ok ? <BadgeCheck size={17} aria-hidden /> : <CircleDashed size={16} aria-hidden />}
      {ok ? `Verified${demo}` : record.status === "pending" ? `Checks in progress${demo}` : `Not verified${demo}`}
    </span>
  );
}

export function Toaster() {
  const toasts = useAvara((s) => s.toasts),
    dismiss = useAvara((s) => s.dismissToast);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex print:hidden flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="on-dark a-rise grain pointer-events-auto flex max-w-md items-center gap-2 bg-teal py-1.5 pr-1.5 pl-4 text-ivory shadow-xl"
          style={{ borderRadius: "8px 12px 7px 13px" }}
        >
          <span className="py-1.5 font-medium">{t.text}</span>
          {t.action && (
            <button
              type="button"
              className="btn-ghost font-bold text-lime"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
