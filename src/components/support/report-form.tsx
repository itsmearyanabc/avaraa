"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { reportKinds } from "@/data/safety";
import { download } from "@/lib/export";
import { reportSchema } from "@/lib/schemas";
import { api } from "@/services";

type Values = z.infer<typeof reportSchema>;

/** Says whether a report was really received. Until the service exists, the answer is no, with a way to keep the text. */
export function ReportForm() {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null),
    box = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(reportSchema), defaultValues: { kind: "", details: "", contact: "" } });
  useEffect(() => {
    if (result) box.current?.focus();
  }, [result]);
  const send = handleSubmit(async (v) => {
    try {
      const r = await api.safety.report(v);
      setResult(
        r.ok ? { ok: true, text: `Thank you. Your reference is ${r.data.reference}.` } : { ok: false, text: r.message },
      );
      if (r.ok) reset();
    } catch {
      setResult({
        ok: false,
        text: "We couldn't send that. Check your connection and try again. In an emergency, call 112.",
      });
    }
  });
  const keep = () => {
    const v = getValues();
    download(
      "avara-report.txt",
      `${v.kind}\n\n${v.details}\n${v.contact ? `\nContact: ${v.contact}\n` : ""}`,
      "text/plain",
    );
  };
  return (
    <form noValidate onSubmit={send} className="sheet grain relative space-y-5 px-5 pt-6 pb-7 sm:px-8 sm:pt-8">
      <Field label="What is it about?" error={errors.kind?.message}>
        {(p) => (
          <select {...p} {...register("kind")} className="field">
            <option value="">Choose one</option>
            {reportKinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="What happened?"
        hint="Where, when, and the name of the listing if you have it."
        error={errors.details?.message}
      >
        {(p) => <textarea {...p} {...register("details")} rows={5} className="field" />}
      </Field>
      <Field label="Email for a reply" optional error={errors.contact?.message}>
        {(p) => <input {...p} {...register("contact")} type="email" autoComplete="email" className="field" />}
      </Field>
      <Button type="submit" look="teal" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : "Send report"}
      </Button>
      {result && (
        <div
          ref={box}
          tabIndex={-1}
          role="status"
          className={`border-l-4 px-4 py-2 outline-none ${result.ok ? "border-ocean" : "border-sunset"}`}
        >
          <p className="font-semibold">{result.text}</p>
          {!result.ok && (
            <button type="button" onClick={keep} className="link min-h-11 font-semibold text-teal">
              Keep a copy of what you wrote
            </button>
          )}
        </div>
      )}
    </form>
  );
}
