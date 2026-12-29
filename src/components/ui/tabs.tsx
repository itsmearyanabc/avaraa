"use client";
import { useId, useRef, type ReactNode } from "react";
import { cx } from "@/lib/format";

/** Folder-tab control with roving focus and arrow keys. Panels are rendered by the caller through the function child. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  children,
  className,
  listClassName,
}: {
  tabs: { id: T; label: ReactNode; count?: number }[];
  value: T;
  onChange: (t: T) => void;
  label: string;
  children: (t: T) => ReactNode;
  className?: string;
  listClassName?: string;
}) {
  const id = useId(),
    list = useRef<HTMLDivElement>(null);
  const move = (d: number) => {
    const i = tabs.findIndex((t) => t.id === value),
      n = tabs[(i + d + tabs.length) % tabs.length];
    onChange(n.id);
    list.current?.querySelector<HTMLElement>(`[data-t="${n.id}"]`)?.focus();
  };
  return (
    <div className={className}>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        className={cx("flex gap-1 overflow-x-auto scrollbar-none", listClassName)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            move(1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            move(-1);
          }
        }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            data-t={t.id}
            id={`${id}-${t.id}`}
            aria-selected={value === t.id}
            aria-controls={`${id}-panel`}
            tabIndex={value === t.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cx(
              "min-h-12 shrink-0 rounded-t-[10px] px-4 font-semibold whitespace-nowrap transition-colors",
              value === t.id
                ? "bg-paper text-teal shadow-[inset_0_4px_0_var(--color-lime),0_-1px_3px_rgb(6_38_40/.14)]"
                : "text-ink-soft hover:bg-paper/50 hover:text-teal",
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="num ml-1.5 font-normal opacity-75">{t.count}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`} tabIndex={-1}>
        {children(value)}
      </div>
    </div>
  );
}
