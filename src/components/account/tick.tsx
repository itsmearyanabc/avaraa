"use client";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

/** A tick box with a sentence beside it, for things someone has to agree to or can choose. */
export function Tick({
  children,
  hint,
  error,
  ...p
}: { children: ReactNode; hint?: string; error?: string } & Omit<ComponentPropsWithRef<"input">, "type" | "id">) {
  const id = useId(),
    note = error ?? hint;
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3.5">
        <input
          {...p}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-n` : undefined}
          className="mt-1 size-5 shrink-0 accent-teal"
        />
        <span>{children}</span>
      </label>
      {error ? (
        <p id={`${id}-n`} role="alert" className="mt-1.5 pl-8.5 text-[0.9375rem] font-medium text-sunset-deep">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-n`} className="mt-1 pl-8.5 text-[0.9375rem] text-ink-soft">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
