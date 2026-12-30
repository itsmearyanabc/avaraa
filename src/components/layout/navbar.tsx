"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bookmark, Menu, UserRound } from "lucide-react";
import { Art, Drop } from "@/components/brand/art";
import { Doodle } from "@/components/brand/doodle";
import { AvaraLogo } from "@/components/brand/logo";
import { Dialog } from "@/components/ui/dialog";
import { useMe } from "@/hooks/use-account";
import { cx } from "@/lib/format";
import { useAvara } from "@/store";
import { MORE, NAV } from "./nav-items";

export function Navbar() {
  const path = usePathname(),
    [open, setOpen] = useState(false),
    saved = useAvara((s) => s.saved.length),
    user = useMe();
  const active = (h: string) => path === h || path.startsWith(`${h}/`);
  /** Signing in and signing up are one errand, so either page lights the button up. */
  const me = ["/sign-in", "/sign-up", "/forgot-password", "/profile"].some(active);
  return (
    <header className="on-dark sticky top-0 z-50 text-ivory">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-lime focus:px-4 focus:py-2 focus:font-bold focus:text-teal"
      >
        Skip to content
      </a>
      <div className="grain bg-teal">
        <div className="wrap flex h-16 items-center gap-2 lg:h-[4.75rem]">
          <AvaraLogo eager className="w-[92px] sm:w-[104px] lg:w-[118px]" />
          <nav aria-label="Main" className="mx-auto hidden lg:block">
            <ul className="flex items-center gap-1 xl:gap-3">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active(n.href) ? "page" : undefined}
                    className="group/nav relative flex min-h-11 items-center px-3 font-semibold"
                  >
                    {n.label}
                    <svg
                      aria-hidden
                      viewBox="0 0 100 12"
                      preserveAspectRatio="none"
                      className={cx(
                        "absolute inset-x-2.5 bottom-0.5 h-2.5 w-[calc(100%-1.25rem)] text-lime transition-[clip-path] duration-300 ease-paper",
                        active(n.href)
                          ? "[clip-path:inset(-50%_-4%_-50%_-4%)]"
                          : "[clip-path:inset(-50%_104%_-50%_-4%)] group-hover/nav:[clip-path:inset(-50%_-4%_-50%_-4%)]",
                      )}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    >
                      <path d="M3 7 C30 2 62 3 97 6" vectorEffect="non-scaling-stroke" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5 lg:ml-0">
            <Link
              href="/saved"
              className={cx("icon-btn relative", active("/saved") && "bg-ivory/15 text-lime")}
              aria-current={active("/saved") ? "page" : undefined}
              aria-label={saved ? `Saved places, ${saved}` : "Saved places"}
            >
              <Bookmark size={22} strokeWidth={2.2} />
              {saved > 0 && (
                <span className="num absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-xs font-bold text-teal">
                  {saved}
                </span>
              )}
            </Link>
            <Link
              href={user ? "/profile" : "/sign-in"}
              aria-current={me ? "page" : undefined}
              aria-label={user ? `${user.name.split(" ")[0]}, your profile` : "Sign in"}
              className={cx(
                "hidden min-h-11 min-w-11 items-center justify-center gap-2 rounded-[7px_10px_6px_11px] px-2.5 font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 active:scale-[0.97] min-[22.5rem]:flex lg:px-4",
                me
                  ? "bg-ivory text-teal"
                  : "hover:bg-ivory/12 hover:text-lime lg:shadow-[inset_0_0_0_2px_rgb(254_245_211/0.55)] lg:hover:shadow-[inset_0_0_0_2px_var(--color-lime)]",
              )}
            >
              <UserRound size={21} strokeWidth={2.2} aria-hidden />
              <span className="hidden lg:inline">{user ? user.name.split(" ")[0] : "Sign in"}</span>
            </Link>
            <Link href="/plan" className="btn btn-sm px-3.5 sm:px-4">
              <span>
                Plan<span className="hidden sm:inline"> with Avara</span>
              </span>
            </Link>
            <button
              type="button"
              className="icon-btn lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu size={25} strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </div>
      <Drop colour="teal" className="h-[30px]! lg:h-[38px]!" />
      <Dialog open={open} onClose={() => setOpen(false)} title="Menu" hideTitle side="right" dark>
        <nav
          aria-label="Menu"
          className="relative -mt-9"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <AvaraLogo className="mb-6 w-28" />
          <ul className="space-y-0.5">
            {NAV.map((n, i) => (
              <li key={n.href} className="a-rise" style={{ "--delay": `${i * 0.04}s` } as React.CSSProperties}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className="display relative inline-block py-2 text-[2rem]"
                >
                  {n.label}
                  {active(n.href) && (
                    <Doodle name="underline" stretch className="absolute inset-x-0 bottom-0 h-3 w-full text-lime" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 border-t-2 border-dashed border-ivory/25 pt-4">
            {MORE.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="flex min-h-11 items-center font-medium">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={user ? "/profile" : "/sign-in"}
            aria-current={me ? "page" : undefined}
            className="btn btn-paper mt-6 w-full"
          >
            {user ? `${user.name.split(" ")[0]}'s profile` : "Sign in"}
          </Link>
          <Art name="suitcase" className="mx-auto mt-8 h-32 w-auto" sizes="180px" />
        </nav>
      </Dialog>
    </header>
  );
}
