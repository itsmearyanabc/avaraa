import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cx } from "@/lib/format";

export const BackLink = ({
  href,
  children,
  light,
}: {
  href: string;
  children: string;
  /** For dark backgrounds. */ light?: boolean;
}) => (
  <Link
    href={href}
    className={cx(
      "-ml-1 inline-flex min-h-11 items-center gap-2 pr-2 font-semibold hover:underline hover:decoration-ocean hover:decoration-2 hover:underline-offset-4",
      light ? "text-ivory" : "text-teal",
    )}
  >
    <ArrowLeft size={19} strokeWidth={2.4} aria-hidden /> {children}
  </Link>
);
