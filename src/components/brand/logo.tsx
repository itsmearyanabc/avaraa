import Image from "next/image";
import Link from "next/link";
import { cx } from "@/lib/format";

/** Official artwork with its background removed pixel-for-pixel. It must always sit on brand teal. */
export const AvaraLogo = ({ className, eager }: { className?: string; eager?: boolean }) => (
  <Link href="/" aria-label="Avara home" className={cx("block shrink-0 rounded-md", className)}>
    <Image
      src="/brand/avara-logo-transparent.png"
      width={470}
      height={297}
      alt="Avara"
      sizes="260px"
      loading={eager ? "eager" : "lazy"}
      className="h-auto w-full"
    />
  </Link>
);
