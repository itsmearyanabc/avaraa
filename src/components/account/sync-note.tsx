"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cloud, CloudAlert, CloudOff, CloudUpload, Laptop } from "lucide-react";
import { Failure } from "@/components/ui/feedback";
import { portable, useMe } from "@/hooks/use-account";
import { HAS_ACCOUNTS } from "@/lib/accounts";
import { cx, plural } from "@/lib/format";
import { useAvara, waitingIn } from "@/store";
import { check } from "@/store/late";

const act = "link font-semibold";
/** Tall enough to tap, without pushing the lines of text apart. */
const button = `${act} -my-2.5 min-h-11`;
const TryAgain = () => (
  <button type="button" className={button} onClick={() => void check()}>
    Try again
  </button>
);

/** In place of a list that has never arrived on this browser and can't be fetched now. */
export const Unreachable = ({ what }: { what: string }) => (
  <div className="wrap pt-10 pb-28">
    <Failure what={what} retry={() => void check()} />
  </div>
);

/** One line about where these things are kept. Quiet when all is well, plain about it when something needs doing. */
export function SyncNote({ className }: { className?: string }) {
  const me = useMe(),
    hydrated = useAvara((s) => s.hydrated),
    linked = useAvara((s) => !!s.account),
    { state, unread } = useAvara((s) => s.sync),
    n = useAvara(waitingIn),
    some = useAvara((s) => !!portable(s));
  if (!HAS_ACCOUNTS || !hydrated) return null;

  const changes = plural(n, "change"),
    they = n === 1 ? "it" : "they";
  let icon = <Cloud />,
    text: ReactNode,
    loud = false;
  if (!me) {
    if (linked && n) {
      loud = true;
      icon = <CloudAlert />;
      text = (
        <>
          You&rsquo;ve been signed out, and {changes} from before {n === 1 ? "is" : "are"} still waiting here.{" "}
          <Link href="/sign-in" className={act}>
            Sign in to save {n === 1 ? "it" : "them"}
          </Link>
        </>
      );
    } else if (some) {
      icon = <Laptop />;
      text = (
        <>
          Only in this browser.{" "}
          <Link href="/sign-up" className={act}>
            Create an account
          </Link>{" "}
          to have it on your other devices too.
        </>
      );
    } else return null;
  } else if (state === "opening") text = "Looking in your account...";
  else if (state === "saved") text = "Saved to your account";
  else if (state === "saving") {
    icon = <CloudUpload />;
    text = "Saving to your account...";
  } else if (state === "closed") {
    loud = true;
    icon = <CloudAlert />;
    text = (
      <>
        Your account isn&rsquo;t open any more, so nothing is being saved to it.{" "}
        <Link href="/sign-in" className={act}>
          Open it again
        </Link>
      </>
    );
  } else if (state === "paused") {
    loud = true;
    icon = <CloudAlert />;
    text =
      "Our team has paused your account, so it takes nothing new. You can still read, download and delete what's in it.";
  } else if (state === "refused") {
    loud = true;
    icon = <CloudAlert />;
    text = (
      <>
        Your account wouldn&rsquo;t take {changes}. {n === 1 ? "It's" : "They're"} still here in this browser.{" "}
        <Link href="/settings/account" className={act}>
          What to do
        </Link>
      </>
    );
  } else {
    loud = true;
    icon = <CloudOff />;
    text = (
      <>
        {state === "busy" ? "Accounts are very busy right now." : "We can't reach your account right now."}{" "}
        {n ? `${changes} will go up when ${they} can.` : "This is the copy in this browser."} <TryAgain />
      </>
    );
  }
  return (
    <div className={cx("text-[0.9375rem] text-ink-soft", className)}>
      <p role={loud ? "status" : undefined} className="flex items-start gap-2.5 [&_svg]:mt-0.5">
        <span aria-hidden className={cx("shrink-0 [&_svg]:size-5", loud ? "text-sunset-deep" : "text-ocean-deep")}>
          {icon}
        </span>
        <span className={cx(loud && "text-ink")}>{text}</span>
      </p>
      {me && unread > 0 && (
        <p className="mt-1.5 pl-[1.875rem]">
          {plural(unread, "trip")} {unread === 1 ? "was" : "were"} saved by a newer version of Avara.{" "}
          <button type="button" className={button} onClick={() => window.location.reload()}>
            Reload to see {unread === 1 ? "it" : "them"}
          </button>
        </p>
      )}
    </div>
  );
}
