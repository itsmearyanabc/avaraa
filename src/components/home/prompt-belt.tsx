import Link from "next/link";
import { Scene } from "@/components/brand/scene";
import { cx } from "@/lib/format";

const PROMPTS = [
  ["Take me to the beach", "/plan?q=Take+me+to+the+beach+for+3+days"],
  ["Plan a weekend escape", "/plan?q=Plan+a+weekend+escape"],
  ["Surprise me", "/plan?q=Surprise+me"],
  ["Plan a date", "/date-night"],
  ["I want mountains", "/plan?q=I+want+mountains,+4+days"],
  ["Something near me", "/nearby"],
];

/**
 * Ready-made requests on a moving belt, like bags coming round at an airport. It stops under a pointer, a finger or the
 * keyboard. When motion is off it becomes a row you can scroll by hand.
 */
export const PromptBelt = ({ className }: { className?: string }) => (
  <Scene eager className={cx("belt", className)}>
    <div className="loop belt-run">
      {[false, true].map((copy) => (
        // The second set fills the gap behind the first. It can be pressed, but isn't read out or tabbed to twice.
        <ul key={String(copy)} aria-hidden={copy || undefined} aria-label={copy ? undefined : "Ideas to start with"}>
          {PROMPTS.map(([label, href]) => (
            <li key={href}>
              <Link
                href={href}
                tabIndex={copy ? -1 : undefined}
                className="slip whitespace-nowrap shadow-[0_3px_8px_-3px_rgb(6_38_40/.5)]!"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </div>
  </Scene>
);
