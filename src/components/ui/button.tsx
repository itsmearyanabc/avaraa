import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "@/lib/format";

type Look = "primary" | "teal" | "paper" | "ghost";
const LOOK: Record<Look, string> = { primary: "btn", teal: "btn btn-teal", paper: "btn btn-paper", ghost: "btn-ghost" };
interface Base {
  look?: Look;
  small?: boolean;
  children: ReactNode;
  className?: string;
}

export function Button({
  look = "primary",
  small,
  className,
  type = "button",
  ...p
}: Base & ComponentPropsWithoutRef<"button">) {
  return <button type={type} className={cx(LOOK[look], small && look !== "ghost" && "btn-sm", className)} {...p} />;
}
export function ButtonLink({ look = "primary", small, className, ...p }: Base & ComponentPropsWithoutRef<typeof Link>) {
  return <Link className={cx(LOOK[look], small && look !== "ghost" && "btn-sm", className)} {...p} />;
}
