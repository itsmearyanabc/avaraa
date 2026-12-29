"use client";
import { cx } from "@/lib/format";

/** A dropdown that turns lime while it is narrowing the results. The first option means "no filter". */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: readonly (readonly [value: string, label: string])[];
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <label className={cx("relative", className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx("field w-full font-semibold", value && "bg-lime! shadow-[inset_0_0_0_2px_var(--color-teal)]!")}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
