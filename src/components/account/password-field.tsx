"use client";
import { useState, type ComponentPropsWithRef } from "react";
import { Field } from "@/components/ui/form";

/** A password that can be looked at while it's being typed. */
export function PasswordField({
  label = "Password",
  hint,
  error,
  ...p
}: { label?: string; hint?: string; error?: string } & Omit<ComponentPropsWithRef<"input">, "type" | "id">) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      {(f) => (
        <div className="relative">
          <input {...f} {...p} type={show ? "text" : "password"} className="field pr-20" />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-pressed={show}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-1 min-w-16 px-3 font-semibold text-teal"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
      )}
    </Field>
  );
}
