import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarDays,
  History,
  IndianRupee,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Plug,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import logo from "../../../public/brand/avara-logo-transparent.png";
import { maySee, ROLES, useSession, type PageKey } from "../data/session";
import type { Role } from "../data/types";
import { cx } from "./format";
import { A, usePath } from "./router";

const NAV: { key: PageKey; name: string; href: string; icon: LucideIcon }[] = [
  { key: "today", name: "Today", href: "/", icon: CalendarDays },
  { key: "people", name: "People", href: "/people", icon: Users },
  { key: "places", name: "Places", href: "/places", icon: MapPin },
  { key: "businesses", name: "Businesses", href: "/businesses", icon: BadgeCheck },
  { key: "reports", name: "Reports", href: "/reports", icon: MessageSquareWarning },
  { key: "money", name: "Money", href: "/money", icon: IndianRupee },
  { key: "team", name: "Team", href: "/team", icon: UserCog },
  { key: "history", name: "History", href: "/history", icon: History },
  { key: "connections", name: "Connections", href: "/connections", icon: Plug },
];

/** Things that wait for someone: shown on Today and as small numbers in the menu. */
export function useWaiting() {
  const { source, me } = useSession();
  return {
    reports: useQuery({
      queryKey: ["records", "reports", "waiting"],
      queryFn: () => source.reports("waiting"),
      enabled: maySee(me.role, "reports"),
    }),
    businesses: useQuery({
      queryKey: ["records", "businesses", "waiting"],
      queryFn: () => source.businesses("waiting"),
      enabled: maySee(me.role, "businesses"),
    }),
  };
}

const Logo = ({ className }: { className?: string }) => (
  <A href="/" aria-label="Avara admin, today" className={cx("block rounded-md", className)}>
    <img src={logo} alt="" width={470} height={297} className="h-auto w-full" />
  </A>
);

function Nav({ onGo }: { onGo?: () => void }) {
  const { me } = useSession(),
    path = usePath(),
    waiting = useWaiting(),
    counts: Partial<Record<PageKey, number>> = {
      reports: waiting.reports.data?.length,
      businesses: waiting.businesses.data?.length,
    };
  return (
    <nav aria-label="Pages">
      <ul className="grid gap-1">
        {NAV.filter((item) => maySee(me.role, item.key)).map(({ key, name, href, icon: Icon }) => {
          const here = href === "/" ? path === "/" : path.startsWith(href),
            count = counts[key];
          return (
            <li key={key} className={cx(key === "money" && "mt-3 border-t border-ivory/20 pt-4")}>
              <A
                href={href}
                onClick={onGo}
                aria-current={here ? "page" : undefined}
                className={cx(
                  "flex min-h-11 items-center gap-3 rounded-[8px_11px_7px_12px] px-3 font-semibold transition-colors",
                  here ? "bg-lime text-teal" : "hover:bg-ivory/10",
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" strokeWidth={2.2} />
                {name}
                {!!count && (
                  <span
                    className={cx(
                      "num ml-auto grid min-w-6 place-items-center rounded-full px-1.5 text-sm font-bold",
                      here ? "bg-teal text-ivory" : "bg-sun text-ink",
                    )}
                  >
                    {count}
                    <span className="sr-only"> waiting</span>
                  </span>
                )}
              </A>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Me() {
  const { me, leave, lookAs } = useSession();
  return (
    <div className="mt-6 border-t border-ivory/20 pt-4">
      <p className="px-3 leading-snug">
        <b className="block">{me.name}</b>
        <span className="text-sm text-ivory/85">{ROLES[me.role].name}</span>
      </p>
      {!lookAs && (
        <button
          type="button"
          onClick={leave}
          className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-semibold hover:bg-ivory/10"
        >
          <LogOut aria-hidden className="size-5" /> Sign out
        </button>
      )}
    </div>
  );
}

/** Always on top in the sample version, so an invented number can't be mistaken for a real one. */
function SampleBand() {
  const { me, lookAs } = useSession();
  if (!lookAs) return null;
  return (
    <section
      aria-label="Sample data"
      className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-sun px-5 py-2.5 text-ink lg:px-10"
    >
      <p className="mr-auto">
        <b>Sample data.</b> These people, businesses and numbers are invented.
      </p>
      <label className="flex items-center gap-2.5 text-[0.9375rem]">
        See it as
        <select
          className="field min-h-10! w-auto! py-1!"
          value={me.role}
          onChange={(e) => lookAs(e.target.value as Role)}
        >
          {Object.entries(ROLES).map(([key, role]) => (
            <option key={key} value={key}>
              {role.name}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}

function MobileMenu() {
  const ref = useRef<HTMLDialogElement>(null),
    path = usePath();
  useEffect(() => ref.current?.close(), [path]);
  return (
    <>
      <button type="button" className="icon-btn" aria-label="Open the menu" onClick={() => ref.current?.showModal()}>
        <Menu className="size-6" />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="dlg dlg-right on-dark w-[min(20rem,88vw)]! bg-teal text-ivory backdrop:bg-teal-deep/60"
      >
        <div className="flex min-h-full flex-col overflow-y-auto p-4">
          <button
            type="button"
            className="icon-btn mb-2 ml-auto"
            aria-label="Close the menu"
            onClick={() => ref.current?.close()}
          >
            <X className="size-6" />
          </button>
          <Nav onGo={() => ref.current?.close()} />
          <Me />
        </div>
      </dialog>
    </>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a href="#main" className="btn btn-sm sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to the page
      </a>
      <aside className="on-dark hidden bg-teal text-ivory lg:block">
        <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto px-4 pt-6 pb-5">
          <Logo className="mb-6 ml-2 w-34" />
          <Nav />
          <div className="mt-auto">
            <Me />
          </div>
        </div>
      </aside>
      <header className="on-dark flex items-center justify-between bg-teal px-4 py-2.5 text-ivory lg:hidden">
        <Logo className="w-20" />
        <MobileMenu />
      </header>
      <div className="min-w-0">
        <SampleBand />
        <main id="main" className="mx-auto w-full max-w-[74rem] px-4 pt-7 pb-20 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
