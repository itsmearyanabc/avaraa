"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { download } from "@/lib/export";
import { partnerSchema } from "@/lib/schemas";
import { api } from "@/services";

type Values = z.infer<typeof partnerSchema>;
const KINDS = ["Stay", "Restaurant or café", "Experience or guide", "Event organiser", "Travel agency"];

export function PartnerForm() {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null),
    box = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(partnerSchema),
    defaultValues: { business: "", kind: "", city: "", email: "", about: "" },
  });
  useEffect(() => {
    if (result) box.current?.focus();
  }, [result]);
  const send = handleSubmit(async (v) => {
    try {
      const r = await api.partners.apply(v);
      setResult(
        r.ok ? { ok: true, text: `Got it. Your reference is ${r.data.reference}.` } : { ok: false, text: r.message },
      );
      if (r.ok) reset();
    } catch {
      setResult({ ok: false, text: "That didn't go through. Check your connection and try again." });
    }
  });
  const keep = () => {
    const v = getValues();
    download(
      "avara-partner-application.txt",
      `${v.business}\n${v.kind}, ${v.city}\n${v.email}\n\n${v.about}\n`,
      "text/plain",
    );
  };
  return (
    <form
      noValidate
      onSubmit={send}
      className="sheet grain on-light relative space-y-5 px-5 pt-6 pb-7 text-ink sm:px-8 sm:pt-8"
    >
      <Field label="Name of the business" error={errors.business?.message}>
        {(p) => <input {...p} {...register("business")} autoComplete="organization" className="field" />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="What do you run?" error={errors.kind?.message}>
          {(p) => (
            <select {...p} {...register("kind")} className="field">
              <option value="">Choose one</option>
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Town or city" error={errors.city?.message}>
          {(p) => <input {...p} {...register("city")} autoComplete="address-level2" className="field" />}
        </Field>
      </div>
      <Field label="Email" error={errors.email?.message}>
        {(p) => <input {...p} {...register("email")} type="email" autoComplete="email" className="field" />}
      </Field>
      <Field label="Why would someone travel for it?" error={errors.about?.message}>
        {(p) => <textarea {...p} {...register("about")} rows={4} className="field" />}
      </Field>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : "Apply"}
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
              Keep a copy
            </button>
          )}
        </div>
      )}
    </form>
  );
}
