"use client";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { cx } from "@/lib/format";

/** Label, hint and error wiring for any control. Pass a render function that receives the ids. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
  optional,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (p: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}) {
  const id = useId(),
    d = error ? `${id}-e` : hint ? `${id}-h` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-soft"> (optional)</span>}
      </label>
      {children({ id, "aria-describedby": d, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={`${id}-e`} role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-sunset-deep">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-h`} className="mt-1.5 text-[0.9375rem] text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Single or multiple choice from paper slips. */
export function Choices<T extends string>({
  legend,
  options,
  value,
  onChange,
  multiple,
  hideLegend,
  className,
}: {
  legend: string;
  options: { id: T; label: ReactNode }[];
  value: T | undefined | T[];
  onChange: (v: T) => void;
  multiple?: boolean;
  hideLegend?: boolean;
  className?: string;
}) {
  const name = useId(),
    on = (id: T) => (Array.isArray(value) ? value.includes(id) : value === id);
  return (
    <fieldset className={cx("min-w-0", className)}>
      <legend className={cx("mb-2 font-semibold", hideLegend && "sr-only")}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.id} className="slip" data-on={on(o.id)}>
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              checked={on(o.id)}
              onChange={() => onChange(o.id)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Stepper({
  label,
  value,
  min = 1,
  max = 20,
  onChange,
  hideLabel,
  unit,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  hideLabel?: boolean;
  unit?: (n: number) => string;
}) {
  return (
    <div role="group" aria-label={label}>
      {!hideLabel && <span className="mb-1.5 block font-semibold">{label}</span>}
      <div className="field inline-flex w-auto items-center gap-1 px-1.5 py-0.5">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={`Fewer: ${label.toLowerCase()}`}
        >
          <Minus size={18} strokeWidth={2.6} className={value <= min ? "opacity-30" : ""} />
        </button>
        <output className="num min-w-8 text-center font-bold" aria-live="polite">
          {unit ? unit(value) : value}
        </output>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`More: ${label.toLowerCase()}`}
        >
          <Plus size={18} strokeWidth={2.6} className={value >= max ? "opacity-30" : ""} />
        </button>
      </div>
    </div>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
  hideLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  format: (n: number) => string;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <div className={cx("flex items-baseline justify-between gap-3", hideLabel && "sr-only")}>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <output htmlFor={id} className="num font-bold text-teal">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--v": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
    </div>
  );
}

export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-5 py-4">
      <div>
        <label htmlFor={id} className="cursor-pointer font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-h`} className="mt-0.5 text-ink-soft">
            {hint}
          </p>
        )}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="switch mt-0.5"
        checked={checked}
        aria-describedby={hint ? `${id}-h` : undefined}
        onChange={(e) => onChange(e.target.checked)}
      />
    </div>
  );
}

export function CitySelect({
  cities,
  className,
  ...p
}: { cities: { id: string; name: string }[] } & ComponentPropsWithoutRef<"select">) {
  return (
    <select className={cx("field", className)} {...p}>
      {cities.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
