"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/format";

const PAGES = [
  ["General", "/settings"],
  ["Account", "/settings/account"],
  ["Privacy", "/settings/privacy"],
  ["Connected accounts", "/settings/integrations"],
] as const;

export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="lg:sticky lg:top-28">
      <ul className="-mx-[clamp(1.125rem,4vw,3rem)] flex gap-1 overflow-x-auto border-b-2 border-line px-[clamp(1.125rem,4vw,3rem)] scrollbar-none lg:mx-0 lg:flex-col lg:border-b-0 lg:px-0">
        {PAGES.map(([l, h]) => (
          <li key={h} className="shrink-0">
            <Link
              href={h}
              aria-current={path === h ? "page" : undefined}
              className={cx(
                "flex min-h-12 items-center px-4 font-semibold whitespace-nowrap transition-colors max-lg:rounded-t-[10px]",
                path === h
                  ? "bg-paper text-teal shadow-[inset_0_4px_0_var(--color-lime)] lg:rounded-r-[9px] lg:shadow-[inset_5px_0_0_var(--color-lime),0_1px_3px_rgb(6_38_40/.16)]"
                  : "text-ink-soft hover:text-teal",
              )}
            >
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
