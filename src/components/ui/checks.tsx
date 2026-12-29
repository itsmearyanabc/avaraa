import { CircleCheck, CircleDashed } from "lucide-react";
import { isSample } from "@/lib/format";
import type { VerificationRecord } from "@/types";
import { DemoTag } from "./feedback";

/** What was checked, item by item. A tick here always comes from the verification record, never from copy. */
export function Checks({ record }: { record: VerificationRecord }) {
  return (
    <div>
      <ul className="divide-y divide-dashed divide-[#c9b988]">
        {record.checks.map((c) => (
          <li key={c.label} className="flex items-center gap-3 py-2.5">
            {c.passed ? (
              <CircleCheck size={21} strokeWidth={2.4} aria-hidden className="shrink-0 text-ocean-deep" />
            ) : (
              <CircleDashed size={21} strokeWidth={2.2} aria-hidden className="shrink-0 text-ink-soft" />
            )}
            <span className="flex-1 font-medium">{c.label}</span>
            <span className={c.passed ? "text-ocean-deep" : "text-ink-soft"}>{c.passed ? "Checked" : "Not yet"}</span>
          </li>
        ))}
      </ul>
      {isSample(record) && <DemoTag className="mt-2">Demo record. No real business was checked.</DemoTag>}
    </div>
  );
}
