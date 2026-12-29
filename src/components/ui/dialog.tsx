"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/format";

/** Modal built on the native <dialog>: focus trapping, Escape and inert background come from the browser. */
export function Dialog({
  open,
  onClose,
  title,
  hideTitle,
  children,
  side = "center",
  className,
  dark,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  children: ReactNode;
  side?: "center" | "right" | "bottom";
  className?: string;
  dark?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cx(
        "dlg grain text-ink backdrop:bg-teal-deep/60",
        dark ? "on-dark bg-teal text-ivory" : "bg-ivory",
        side === "center" && "dlg-center",
        side === "right" && "dlg-right",
        side === "bottom" && "dlg-bottom",
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[inherit] min-h-full flex-col overflow-y-auto overscroll-contain">
          <div className="flex items-start justify-between gap-4 px-5 pt-4 sm:px-7 sm:pt-6">
            <h2 id={id} className={cx("h-md pt-1.5", hideTitle && "sr-only")}>
              {title}
            </h2>
            <button type="button" className="icon-btn ml-auto -mr-2" onClick={onClose} aria-label="Close">
              <X size={22} strokeWidth={2.4} />
            </button>
          </div>
          <div className="flex-1 px-5 pt-3 pb-6 sm:px-7 sm:pb-8">{children}</div>
        </div>
      )}
    </dialog>
  );
}
