"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/format";

export interface MenuAction {
  label: string;
  hint?: string;
  icon?: ReactNode;
  run: () => void;
  danger?: boolean;
}
/** A button that opens a short list of actions. Closes on Escape, on choosing, and when focus or a click lands elsewhere. */
export function Menu({
  label,
  actions,
  icon,
  iconOnly,
  className,
  align = "left",
}: {
  label: string;
  actions: MenuAction[];
  icon?: ReactNode;
  iconOnly?: boolean;
  className?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false),
    root = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className={cx("relative inline-block", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={iconOnly ? label : undefined}
        onClick={() => setOpen(!open)}
        className={iconOnly ? "icon-btn" : "btn btn-paper btn-sm"}
      >
        {icon}
        {!iconOnly && (
          <>
            {label}
            <ChevronDown
              size={17}
              strokeWidth={2.6}
              aria-hidden
              className={cx("transition-transform", open && "rotate-180")}
            />
          </>
        )}
      </button>
      {open && (
        <ul
          className={cx(
            "sheet a-rise absolute top-full z-30 mt-2 min-w-60 py-1.5",
            align === "right" ? "right-0" : "left-0",
          )}
          style={{ borderRadius: "6px 9px 5px 10px" }}
        >
          {actions.map((a) => (
            <li key={a.label}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  a.run();
                }}
                className={cx(
                  "flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left font-medium hover:bg-ivory",
                  a.danger && "text-sunset-deep",
                )}
              >
                {a.icon}
                <span>
                  <span className="block">{a.label}</span>
                  {a.hint && <span className="block text-sm text-ink-soft">{a.hint}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
